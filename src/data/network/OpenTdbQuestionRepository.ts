/**
 * OpenTdbQuestionRepository.ts — adapta a OpenTDB ao modelo interno.
 *
 * DiceRollScreen pede três perguntas através do contrato QuestionRepository.
 * Este repositório valida e converte JSON e impõe um limite ao tempo de rede.
 */
import { decode } from 'he';

import type { Category, Question, QuestionType } from '../../domain/Question';
import type { QuestionRepository } from '../../domain/QuestionRepository';

const OPEN_TDB_URL = 'https://opentdb.com/api.php';
const OPEN_TDB_TIMEOUT_MS = 15000;

const CATEGORY_IDS: Record<Category, number> = {
  ART: 25,
  SCIENCE: 17,
  HISTORY: 23,
  CINEMA: 11,
  VIDEOGAMES: 15,
  MUSIC: 12,
};

interface OpenTdbQuestionJson {
  readonly question: string;
  readonly correct_answer: string;
  readonly incorrect_answers: string[];
}

interface OpenTdbPayload {
  readonly response_code: number;
  readonly results: OpenTdbQuestionJson[];
}

/** Baralha uma cópia das respostas sem alterar os dados recebidos da API. */
function shuffleAnswers(answers: string[]): string[] {
  const shuffledAnswers = [...answers];

  for (let index = shuffledAnswers.length - 1; index > 0; index -= 1) {
    const swapIndex = Math.floor(Math.random() * (index + 1));
    [shuffledAnswers[index], shuffledAnswers[swapIndex]] = [
      shuffledAnswers[swapIndex],
      shuffledAnswers[index],
    ];
  }

  return shuffledAnswers;
}

/** Traduz o formato interno para os valores que a OpenTDB espera no URL. */
function toOpenTdbType(type: QuestionType): 'boolean' | 'multiple' {
  return type === 'TRUE_FALSE' ? 'boolean' : 'multiple';
}

/** Converte as respostas em JSON para perguntas prontas a apresentar no jogo. */
function mapQuestion(
  category: Category,
  type: QuestionType,
  questionJson: OpenTdbQuestionJson,
): Question {
  const correctAnswer = decode(questionJson.correct_answer);
  const incorrectAnswers = questionJson.incorrect_answers.map(answer =>
    decode(answer),
  );

  return {
    category,
    type,
    text: decode(questionJson.question),
    correctAnswer,
    answers: shuffleAnswers([correctAnswer, ...incorrectAnswers]),
  };
}

/** Cria o mesmo tipo de erro AbortError usado por fetch quando o jogador cancela. */
function createAbortError(): Error {
  const error = new Error('The OpenTDB request was cancelled.');
  error.name = 'AbortError';
  return error;
}

/** Implementa o contrato do domínio usando a API pública OpenTDB. */
export class OpenTdbQuestionRepository implements QuestionRepository {
  /** Faz o pedido HTTPS e devolve exatamente a quantidade pedida de perguntas. */
  async getQuestions(
    category: Category,
    type: QuestionType,
    amount: number,
    signal: AbortSignal,
  ): Promise<Question[]> {
    if (!Number.isInteger(amount) || amount < 1) {
      throw new Error('The requested question count must be a positive integer.');
    }

    const requestUrl =
      OPEN_TDB_URL +
      '?amount=' +
      amount +
      '&category=' +
      CATEGORY_IDS[category] +
      '&type=' +
      toOpenTdbType(type);

    if (signal.aborted) {
      throw createAbortError();
    }

    const requestController = new AbortController();
    let didTimeOut = false;
    let wasCancelledByCaller = false;
    const cancelWithCaller = () => {
      wasCancelledByCaller = true;
      requestController.abort();
    };

    signal.addEventListener('abort', cancelWithCaller, { once: true });
    const timeoutId = setTimeout(() => {
      didTimeOut = true;
      requestController.abort();
    }, OPEN_TDB_TIMEOUT_MS);

    try {
      const response = await fetch(requestUrl, {
        signal: requestController.signal,
      });

      if (!response.ok) {
        throw new Error('OpenTDB returned HTTP ' + response.status + '.');
      }

      const payload = (await response.json()) as OpenTdbPayload;

      if (payload.response_code !== 0 || !Array.isArray(payload.results)) {
        throw new Error('OpenTDB could not provide this question block.');
      }

      if (payload.results.length !== amount) {
        throw new Error('OpenTDB returned an incomplete question block.');
      }

      return payload.results.map(questionJson =>
        mapQuestion(category, type, questionJson),
      );
    } catch (error) {
      if (wasCancelledByCaller || signal.aborted) {
        throw createAbortError();
      }

      if (didTimeOut) {
        throw new Error(
          'OpenTDB request timed out after ' +
            OPEN_TDB_TIMEOUT_MS / 1000 +
            ' seconds.',
        );
      }

      throw error;
    } finally {
      clearTimeout(timeoutId);
      signal.removeEventListener('abort', cancelWithCaller);
    }
  }
}

/** Instância partilhada pelo ecrã para manter a origem das perguntas isolada. */
export const questionRepository: QuestionRepository =
  new OpenTdbQuestionRepository();

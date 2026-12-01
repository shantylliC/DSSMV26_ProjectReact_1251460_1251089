/**
 * OpenTdbQuestionRepository.ts â€” adapta a OpenTDB ao modelo interno.
 *
 * DiceRollScreen pede trÃªs perguntas atravÃ©s do contrato QuestionRepository.
 * Esta classe monta o URL, valida a resposta JSON, descodifica entidades HTML
 * e baralha as opÃ§Ãµes antes de entregar objetos Question Ã  interface.
 */
import { decode } from 'he';

import type { Category, Question, QuestionType } from '../../domain/Question';
import type { QuestionRepository } from '../../domain/QuestionRepository';

const OPEN_TDB_URL = 'https://opentdb.com/api.php';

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

/** Baralha uma cÃ³pia das respostas sem alterar os dados recebidos da API. */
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

/** Implementa o contrato do domÃ­nio usando a API pÃºblica OpenTDB. */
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

    const response = await fetch(requestUrl, { signal });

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
  }
}

/** InstÃ¢ncia partilhada pelo ecrÃ£ para manter a origem das perguntas isolada. */
export const questionRepository: QuestionRepository =
  new OpenTdbQuestionRepository();

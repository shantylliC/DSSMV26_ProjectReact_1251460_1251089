/**
 * GameSession.ts — controla o estado e as regras de uma partida.
 *
 * DiceRollScreen chama esta classe ao carregar um bloco, iniciar uma pergunta,
 * avaliar uma resposta ou terminar o tempo. A sessão guarda progresso, pontos
 * e streak, sem depender de componentes visuais nem da API OpenTDB.
 */
import type { Question } from './Question';
import { ScoreCalculator } from './ScoreCalculator';

export const QUESTIONS_PER_BLOCK = 3;
export const TOTAL_QUESTION_COUNT = 15;

// Valores de teste iguais aos usados pelo modo Deus da aplicação Android.
const GOD_MODE_SCORE = 999999;
const GOD_MODE_STREAK = 15;
export const TOTAL_BLOCK_COUNT = TOTAL_QUESTION_COUNT / QUESTIONS_PER_BLOCK;

export type GameState =
  | 'WAITING_FOR_ROLL'
  | 'LOADING_BLOCK'
  | 'IN_BREAK'
  | 'PLAYING_QUESTION'
  | 'FINISHED';

/** Mantém os dados transitórios e as transições de uma partida completa. */
export class GameSession {
  private state: GameState = 'WAITING_FOR_ROLL';
  private currentBlock: readonly Question[] = [];
  private currentQuestionIndex = 0;
  private totalScore = 0;
  private currentStreak = 0;
  private bestStreak = 0;
  private readonly godModeEnabled: boolean;
  private readonly totalQuestionCount: number;

  /** Prepara uma partida normal de 15 perguntas ou um bloco de teste de três. */
  constructor(godModeEnabled = false) {
    this.godModeEnabled = godModeEnabled;
    this.totalQuestionCount = godModeEnabled
      ? QUESTIONS_PER_BLOCK
      : TOTAL_QUESTION_COUNT;
    if (godModeEnabled) {
      this.applyGodModeStats();
    }
  }

  /** Autoriza um lançamento apenas quando o jogo está à espera dos dados. */
  beginBlockLoading(): boolean {
    if (this.state !== 'WAITING_FOR_ROLL') return false;
    this.currentBlock = [];
    this.state = 'LOADING_BLOCK';
    return true;
  }

  /** Cancela um bloco que falhou ou foi interrompido antes de ser apresentado. */
  cancelBlockLoading(): void {
    if (this.state === 'LOADING_BLOCK') {
      this.currentBlock = [];
      this.state = 'WAITING_FOR_ROLL';
    }
  }

  /** Guarda exatamente três perguntas e prepara o resumo do bloco. */
  startNewBlock(questions: readonly Question[]): boolean {
    if (
      this.state !== 'LOADING_BLOCK' ||
      questions.length !== QUESTIONS_PER_BLOCK ||
      this.currentQuestionIndex % QUESTIONS_PER_BLOCK !== 0
    ) return false;

    this.currentBlock = [...questions];
    this.state = 'IN_BREAK';
    return true;
  }

  /** Passa do resumo para a pergunta atual, se houver uma pergunta carregada. */
  startQuestion(): boolean {
    if (this.state !== 'IN_BREAK' || this.getCurrentQuestion() === null) {
      return false;
    }
    this.state = 'PLAYING_QUESTION';
    return true;
  }

  /** Avalia uma resposta, atualiza pontos/streak e avança o estado da partida. */
  processAnswer(selectedAnswer: string, timeRemainingSeconds: number): boolean {
    const question = this.getCurrentQuestion();
    if (this.state !== 'PLAYING_QUESTION' || question === null) return false;

    const isCorrect =
      selectedAnswer === question.correctAnswer && timeRemainingSeconds > 0;
    if (this.godModeEnabled) {
      // As respostas continuam a ser avaliadas, mas os valores de teste mantêm-se máximos.
      this.applyGodModeStats();
    } else if (isCorrect) {
      this.currentStreak += 1;
      this.bestStreak = Math.max(this.bestStreak, this.currentStreak);
      this.totalScore += ScoreCalculator.calculate(
        timeRemainingSeconds,
        this.currentStreak,
      );
    } else {
      this.currentStreak = 0;
    }

    this.advanceQuestion();
    return isCorrect;
  }

  /** Aplica a penalização de timeout e avança sem aceitar uma resposta tardia. */
  processTimeout(): boolean {
    if (
      this.state !== 'PLAYING_QUESTION' ||
      this.getCurrentQuestion() === null
    ) return false;

    if (this.godModeEnabled) {
      this.applyGodModeStats();
    } else {
      this.currentStreak = 0;
    }
    this.advanceQuestion();
    return true;
  }

  /** Devolve a pergunta ativa dentro do bloco de três, ou null se não existir. */
  getCurrentQuestion(): Question | null {
    if (
      this.state === 'FINISHED' ||
      this.currentQuestionIndex >= this.totalQuestionCount
    ) return null;

    return this.currentBlock[this.currentQuestionIndex % QUESTIONS_PER_BLOCK] ??
      null;
  }

  /** Devolve a fase atual para a interface escolher o ecrã a apresentar. */
  getState(): GameState { return this.state; }
  /** Devolve o índice global, começando em zero, para calcular o progresso. */
  getCurrentQuestionIndex(): number { return this.currentQuestionIndex; }
  /** Devolve o número de pergunta apresentado ao jogador, começando em um. */
  getQuestionNumber(): number {
    return Math.min(this.currentQuestionIndex + 1, this.totalQuestionCount);
  }
  /** Devolve o limite de perguntas configurado para esta partida. */
  getTotalQuestionCount(): number { return this.totalQuestionCount; }
  /** Devolve a pontuação acumulada durante esta partida. */
  getTotalScore(): number { return this.totalScore; }
  /** Devolve a série atual de respostas corretas consecutivas. */
  getCurrentStreak(): number { return this.currentStreak; }
  /** Devolve o maior streak conseguido até ao momento. */
  getBestStreak(): number { return this.bestStreak; }

  /** Limpa a sessão ao sair do ecrã para uma nova partida começar do zero. */
  reset(): void {
    this.state = 'WAITING_FOR_ROLL';
    this.currentBlock = [];
    this.currentQuestionIndex = 0;
    this.totalScore = 0;
    this.currentStreak = 0;
    this.bestStreak = 0;
    if (this.godModeEnabled) {
      this.applyGodModeStats();
    }
  }

  /** Avança e decide se continua, pede novo lançamento ou termina. */
  private advanceQuestion(): void {
    this.currentQuestionIndex += 1;
    if (this.currentQuestionIndex >= this.totalQuestionCount) {
      this.state = 'FINISHED';
    } else if (this.currentQuestionIndex % QUESTIONS_PER_BLOCK === 0) {
      this.state = 'WAITING_FOR_ROLL';
    } else {
      this.state = 'IN_BREAK';
    }
  }

  /** Reaplica os valores máximos depois de cada resposta do modo Deus. */
  private applyGodModeStats(): void {
    this.totalScore = GOD_MODE_SCORE;
    this.currentStreak = GOD_MODE_STREAK;
    this.bestStreak = GOD_MODE_STREAK;
  }
}

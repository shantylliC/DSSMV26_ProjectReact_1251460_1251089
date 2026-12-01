/**
 * QuestionRepository.ts â€” contrato do domÃ­nio para obter perguntas.
 *
 * O ecrÃ£ do jogo depende deste contrato; a implementaÃ§Ã£o OpenTDB fica na
 * camada data/network. O AbortSignal permite cancelar pedidos interrompidos.
 */
import type { Category, Question, QuestionType } from './Question';

export interface QuestionRepository {
  /** Pede uma quantidade de perguntas e permite cancelar a operaÃ§Ã£o. */
  getQuestions(
    category: Category,
    type: QuestionType,
    amount: number,
    signal: AbortSignal,
  ): Promise<Question[]>;
}

/**
 * Question.ts â€” conceitos puros usados pelo bloco de perguntas.
 *
 * OpenTdbQuestionRepository converte a resposta externa nestes tipos; o ecrÃ£
 * dos dados recebe um bloco de Question sem depender do formato JSON da API.
 */
export type Category =
  | 'ART'
  | 'SCIENCE'
  | 'HISTORY'
  | 'CINEMA'
  | 'VIDEOGAMES'
  | 'MUSIC';

export type QuestionType = 'TRUE_FALSE' | 'MULTIPLE_CHOICE';

export interface Question {
  readonly category: Category;
  readonly type: QuestionType;
  readonly text: string;
  readonly correctAnswer: string;
  readonly answers: readonly string[];
}

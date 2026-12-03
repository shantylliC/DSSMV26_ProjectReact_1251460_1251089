/**
 * ScoreCalculator.ts — regra matemática única para calcular os pontos.
 *
 * GameSession usa esta função quando uma resposta correta chega antes do
 * fim do tempo. A fórmula é a mesma do projeto Android: base + tempo + streak.
 */
export class ScoreCalculator {
  /** Devolve 0 sem tempo; caso contrário aplica base, tempo e streak. */
  static calculate(timeRemainingSeconds: number, currentStreak: number): number {
    if (timeRemainingSeconds <= 0) return 0;
    return 10 + timeRemainingSeconds * 15 + currentStreak * 25;
  }
}

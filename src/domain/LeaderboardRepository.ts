/**
 * LeaderboardRepository.ts — define os dados e operações do ranking.
 *
 * LeaderboardScreen pede o Top 10 e envia o resultado através deste contrato.
 * A implementação de rede cumpre estas operações sem pôr HTTP no ecrã nem
 * regras de pontuação dentro do repositório.
 */

/** Resultado da partida que a aplicação envia quando termina a pergunta 15. */
export interface GameResult {
  readonly playerId: string;
  readonly nickname: string;
  readonly score: number;
  readonly bestStreak: number;
}

/** Jogador devolvido pelo Supabase para uma linha do Top 10. */
export interface LeaderboardPlayer {
  readonly id: string;
  readonly nickname: string;
  readonly score: number;
  readonly bestStreak: number;
}

/** Pontuação e streak máximos guardados para o perfil atual. */
export interface PlayerStats {
  readonly bestScore: number;
  readonly bestStreak: number;
}

/** Contrato de leitura e gravação usado pelo ecrã do leaderboard. */
export interface LeaderboardRepository {
  /** Guarda ou atualiza o jogador identificado pelo mesmo ID. */
  submitResult(result: GameResult): Promise<void>;
  /** Devolve os dez melhores jogadores, já ordenados pelo servidor. */
  getTop10(): Promise<readonly LeaderboardPlayer[]>;
  /** Lê os recordes de um jogador, mesmo quando não está no Top 10. */
  getPlayerStats(playerId: string): Promise<PlayerStats | null>;
}

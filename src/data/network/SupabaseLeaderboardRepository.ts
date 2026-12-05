/**
 * SupabaseLeaderboardRepository.ts — comunica com a tabela players do Supabase.
 *
 * LeaderboardScreen usa este repositório para enviar o resultado com upsert e
 * pedir o Top 10. O mesmo ID atualiza o jogador existente; o trigger SQL da
 * tabela conserva separadamente a pontuação e o streak máximos.
 */
import type {
  GameResult,
  LeaderboardPlayer,
  LeaderboardRepository,
  PlayerStats,
} from '../../domain/LeaderboardRepository';
import {
  SUPABASE_ANON_KEY,
  SUPABASE_PLAYERS_ENDPOINT,
} from './supabaseConfig';

const REQUEST_TIMEOUT_MS = 15000;

/** Faz um pedido REST com os cabeçalhos Supabase e um limite de espera. */
async function requestPlayers(
  query: string,
  method: 'GET' | 'POST',
  body?: string,
): Promise<Response> {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
  const headers: Record<string, string> = {
    apikey: SUPABASE_ANON_KEY,
    Authorization: 'Bearer ' + SUPABASE_ANON_KEY,
  };

  if (body !== undefined) {
    headers['Content-Type'] = 'application/json';
    headers.Prefer = 'resolution=merge-duplicates,return=minimal';
  }

  try {
    const options: RequestInit = {
      method,
      headers,
      signal: controller.signal,
    };
    if (body !== undefined) options.body = body;
    return await fetch(SUPABASE_PLAYERS_ENDPOINT + query, options);
  } finally {
    clearTimeout(timeoutId);
  }
}

/** Converte respostas HTTP recusadas em erros tratáveis pelo ecrã. */
async function requireSuccessfulResponse(response: Response): Promise<void> {
  if (response.ok) return;
  const details = await response.text();
  throw new Error(
    'Supabase returned HTTP ' +
      response.status +
      (details.length > 0 ? ': ' + details : '.'),
  );
}

/** Valida uma linha JSON e converte os nomes do servidor para o modelo da app. */
function mapLeaderboardPlayer(value: unknown): LeaderboardPlayer {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) {
    throw new Error('Supabase returned an invalid player row.');
  }
  const row = value as Record<string, unknown>;
  const score = Number(row.score);
  const bestStreak = Number(row.best_streak);
  if (
    typeof row.id !== 'string' ||
    typeof row.nickname !== 'string' ||
    !Number.isInteger(score) ||
    !Number.isInteger(bestStreak)
  ) {
    throw new Error('Supabase returned incomplete player data.');
  }
  return { id: row.id, nickname: row.nickname, score, bestStreak };
}

/** Implementa os pedidos REST definidos pelo contrato do domínio. */
class SupabaseLeaderboardRepository implements LeaderboardRepository {
  /** Envia o resultado por ID; o trigger SQL conserva os dois máximos. */
  async submitResult(result: GameResult): Promise<void> {
    if (
      result.playerId.length === 0 ||
      result.nickname.trim().length === 0 ||
      !Number.isInteger(result.score) ||
      result.score < 0 ||
      !Number.isInteger(result.bestStreak) ||
      result.bestStreak < 0
    ) {
      throw new Error('The game result is invalid.');
    }
    const response = await requestPlayers(
      '?on_conflict=id',
      'POST',
      JSON.stringify({
        id: result.playerId,
        nickname: result.nickname,
        score: result.score,
        best_streak: result.bestStreak,
      }),
    );
    await requireSuccessfulResponse(response);
  }

  /** Procura os recordes por UUID, sem depender de o jogador estar no Top 10. */
  async getPlayerStats(playerId: string): Promise<PlayerStats | null> {
    if (playerId.length === 0) {
      throw new Error('The player ID is invalid.');
    }

    const response = await requestPlayers(
      '?select=id,nickname,score,best_streak&id=eq.' +
        encodeURIComponent(playerId) +
        '&limit=1',
      'GET',
    );
    await requireSuccessfulResponse(response);
    const payload: unknown = await response.json();

    if (!Array.isArray(payload)) {
      throw new Error('Supabase returned invalid player stats.');
    }
    if (payload.length === 0) {
      return null;
    }

    const player = mapLeaderboardPlayer(payload[0]);
    return {
      bestScore: player.score,
      bestStreak: player.bestStreak,
    };
  }
  /** Lê pontuação decrescente, streak como desempate e limita a dez linhas. */
  async getTop10(): Promise<readonly LeaderboardPlayer[]> {
    const response = await requestPlayers(
      '?select=id,nickname,score,best_streak' +
        '&order=score.desc,best_streak.desc,nickname.asc&limit=10',
      'GET',
    );
    await requireSuccessfulResponse(response);
    const payload: unknown = await response.json();
    if (!Array.isArray(payload)) {
      throw new Error('Supabase returned an invalid leaderboard.');
    }
    return payload.map(mapLeaderboardPlayer);
  }
}

/** Instância partilhada pelo ecrã para todas as leituras e submissões. */
export const leaderboardRepository: LeaderboardRepository =
  new SupabaseLeaderboardRepository();

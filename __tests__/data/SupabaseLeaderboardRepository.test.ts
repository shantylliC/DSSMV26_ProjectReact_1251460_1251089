/**
 * Testa os pedidos REST do leaderboard, validação e mapeamento do Supabase.
 * Todos os pedidos usam fetch simulado e não alteram a base de dados real.
 */
import { leaderboardRepository } from '../../src/data/network/SupabaseLeaderboardRepository';
import type { GameResult } from '../../src/domain/LeaderboardRepository';

const originalFetch = globalThis.fetch;
const result: GameResult = { playerId: 'player-1', nickname: 'Dice', score: 500, bestStreak: 8 };
const response = (body: unknown, ok = true, status = 200) => ({ ok, status, json: async () => body, text: async () => 'server error' }) as Response;
afterEach(() => { globalThis.fetch = originalFetch; jest.useRealTimers(); });

describe('leaderboardRepository', () => {
  it('envia resultado válido com upsert pelo ID e campos REST corretos', async () => {
    const fetchMock = jest.fn().mockResolvedValue(response(null, true, 201));
    globalThis.fetch = fetchMock as typeof fetch;
    await leaderboardRepository.submitResult(result);
    expect(String(fetchMock.mock.calls[0][0])).toContain('?on_conflict=id');
    expect((fetchMock.mock.calls[0][1] as RequestInit).method).toBe('POST');
    expect((fetchMock.mock.calls[0][1] as RequestInit).body).toBe(JSON.stringify({ id: 'player-1', nickname: 'Dice', score: 500, best_streak: 8 }));
    expect((fetchMock.mock.calls[0][1] as RequestInit).headers).toMatchObject({ Prefer: 'resolution=merge-duplicates,return=minimal' });
  });

  it('não envia uma pontuação inválida e apresenta falhas HTTP', async () => {
    await expect(leaderboardRepository.submitResult({ ...result, score: -1 })).rejects.toThrow('invalid');
    expect(globalThis.fetch).toBe(originalFetch);
    globalThis.fetch = jest.fn().mockResolvedValue(response(null, false, 500)) as typeof fetch;
    await expect(leaderboardRepository.submitResult(result)).rejects.toThrow('HTTP 500');
  });

  it('mapeia o Top 10 e pede ordenação e limite ao endpoint', async () => {
    const fetchMock = jest.fn().mockResolvedValue(response([{ id: 'p1', nickname: 'Ace', score: '900', best_streak: '12' }]));
    globalThis.fetch = fetchMock as typeof fetch;
    await expect(leaderboardRepository.getTop10()).resolves.toEqual([{ id: 'p1', nickname: 'Ace', score: 900, bestStreak: 12 }]);
    expect(String(fetchMock.mock.calls[0][0])).toContain('limit=10');
    expect(String(fetchMock.mock.calls[0][0])).toContain('score.desc');
  });

  it('devolve recordes ou null e rejeita uma linha incompleta', async () => {
    globalThis.fetch = jest.fn().mockResolvedValue(response([{ id: 'p1', nickname: 'Ace', score: 900, best_streak: 12 }])) as typeof fetch;
    await expect(leaderboardRepository.getPlayerStats('p1')).resolves.toEqual({ bestScore: 900, bestStreak: 12 });
    globalThis.fetch = jest.fn().mockResolvedValue(response([])) as typeof fetch;
    await expect(leaderboardRepository.getPlayerStats('missing')).resolves.toBeNull();
    globalThis.fetch = jest.fn().mockResolvedValue(response([{ id: 'p1', nickname: 'Ace', score: 'bad', best_streak: 12 }])) as typeof fetch;
    await expect(leaderboardRepository.getTop10()).rejects.toThrow('incomplete player data');
  });
  it('cancela um pedido que excede 15 segundos', async () => {
    jest.useFakeTimers();
    globalThis.fetch = jest.fn((_url, init) => new Promise((_resolve, reject) => {
      (init?.signal as AbortSignal).addEventListener('abort', () => reject(Object.assign(new Error('aborted'), { name: 'AbortError' })), { once: true });
    })) as typeof fetch;
    const pending = leaderboardRepository.getTop10().then(() => null, error => error);
    await jest.advanceTimersByTimeAsync(15000);
    const error = await pending;
    expect(error).toMatchObject({ name: 'AbortError' });
  });
});




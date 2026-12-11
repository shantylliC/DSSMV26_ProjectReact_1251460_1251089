/**
 * Testa restauração, criação e remoção do perfil através do Provider.
 * UUID e repositório são simulados; não há login remoto nem dados reais.
 */
jest.mock('../../src/data/local/AsyncStoragePlayerRepository', () => {
  const mockPlayerRepository = { getLocalPlayer: jest.fn(), saveLocalPlayer: jest.fn(), clearLocalPlayer: jest.fn() };
  return { playerRepository: mockPlayerRepository, __mockPlayerRepository: mockPlayerRepository };
});
jest.mock('react-native-uuid', () => ({ __esModule: true, default: { v4: jest.fn(() => 'uuid-fixed') } }));
import React from 'react';
import { Text } from 'react-native';
import ReactTestRenderer, { act } from 'react-test-renderer';
import { PlayerSessionProvider, usePlayerSession } from '../../src/application/PlayerSessionContext';
import type { Player } from '../../src/domain/Player';

const playerRepositoryMock = (jest.requireMock('../../src/data/local/AsyncStoragePlayerRepository') as { __mockPlayerRepository: { getLocalPlayer: jest.Mock; saveLocalPlayer: jest.Mock; clearLocalPlayer: jest.Mock } }).__mockPlayerRepository;
let session: ReturnType<typeof usePlayerSession> | undefined;
function Probe() { session = usePlayerSession(); return <Text>{session.player?.nickname ?? 'no-player'}</Text>; }
const savedPlayer: Player = { id: 'saved-id', nickname: 'Saved' };
let renderer: ReactTestRenderer.ReactTestRenderer;

beforeEach(() => { jest.clearAllMocks(); playerRepositoryMock.getLocalPlayer.mockResolvedValue(null); playerRepositoryMock.saveLocalPlayer.mockResolvedValue(undefined); playerRepositoryMock.clearLocalPlayer.mockResolvedValue(undefined); session = undefined; });
async function mountProvider(): Promise<ReactTestRenderer.ReactTestRenderer> { await act(async () => { renderer = ReactTestRenderer.create(<PlayerSessionProvider><Probe /></PlayerSessionProvider>); await Promise.resolve(); }); return renderer; }

describe('PlayerSessionProvider', () => {
  it('restaura um perfil guardado ao iniciar', async () => {
    playerRepositoryMock.getLocalPlayer.mockResolvedValue(savedPlayer);
    await mountProvider();
    expect(session?.player).toEqual(savedPlayer);
    expect(session?.isInitializing).toBe(false);
  });
  it('normaliza nickname, cria UUID local, guarda o perfil e atualiza o estado', async () => {
    await mountProvider();
    await act(async () => { await session?.login('  Dice  '); });
    expect(playerRepositoryMock.saveLocalPlayer).toHaveBeenCalledWith({ id: 'uuid-fixed', nickname: 'Dice' });
    expect(session?.player).toEqual({ id: 'uuid-fixed', nickname: 'Dice' });
  });
  it('rejeita nickname vazio ou superior a nove caracteres sem guardar', async () => {
    await mountProvider();
    await expect(session?.login('   ')).rejects.toThrow();
    await expect(session?.login('TooLongName')).rejects.toThrow();
    expect(playerRepositoryMock.saveLocalPlayer).not.toHaveBeenCalled();
  });
  it('apaga o perfil e limpa o estado ao terminar sessão', async () => {
    await mountProvider();
    await act(async () => { await session?.login('Dice'); });
    await act(async () => { await session?.logout(); });
    expect(playerRepositoryMock.clearLocalPlayer).toHaveBeenCalledTimes(1);
    expect(session?.player).toBeNull();
  });
  it('permite repetir a leitura local depois de uma falha inicial', async () => {
    playerRepositoryMock.getLocalPlayer.mockResolvedValueOnce(null).mockResolvedValueOnce(savedPlayer);
    await mountProvider();
    await act(async () => { await session?.retryInitialization(); });
    expect(session?.player).toEqual(savedPlayer);
    expect(session?.initializationFailed).toBe(false);
  });
});


/**
 * Testa a persistência do perfil no adaptador AsyncStorage.
 * O armazenamento é simulado para que os testes não alterem dados do telemóvel.
 */
jest.mock('@react-native-async-storage/async-storage', () => {
  const mockStorage = { getItem: jest.fn(), setItem: jest.fn(), removeItem: jest.fn() };
  return { createAsyncStorage: jest.fn(() => mockStorage), __mockStorage: mockStorage };
});
import { AsyncStoragePlayerRepository } from '../../src/data/local/AsyncStoragePlayerRepository';
import type { Player } from '../../src/domain/Player';

const storage = (jest.requireMock('@react-native-async-storage/async-storage') as { __mockStorage: { getItem: jest.Mock; setItem: jest.Mock; removeItem: jest.Mock } }).__mockStorage;
const repository = new AsyncStoragePlayerRepository();
const player: Player = { id: 'uuid-1', nickname: 'Dice' };
beforeEach(() => { jest.clearAllMocks(); storage.getItem.mockResolvedValue(null); storage.setItem.mockResolvedValue(undefined); storage.removeItem.mockResolvedValue(undefined); });

describe('AsyncStoragePlayerRepository', () => {
  it('guarda e recupera o perfil serializado', async () => {
    await repository.saveLocalPlayer(player);
    expect(storage.setItem).toHaveBeenCalledWith('player-profile', JSON.stringify(player));
    storage.getItem.mockResolvedValue(JSON.stringify(player));
    await expect(repository.getLocalPlayer()).resolves.toEqual(player);
  });
  it('devolve null quando não há perfil', async () => {
    await expect(repository.getLocalPlayer()).resolves.toBeNull();
  });
  it('remove JSON inválido em vez de o devolver como perfil', async () => {
    storage.getItem.mockResolvedValue('{invalid json');
    await expect(repository.getLocalPlayer()).resolves.toBeNull();
    expect(storage.removeItem).toHaveBeenCalledWith('player-profile');
  });
  it('limpa apenas a chave do perfil', async () => {
    await repository.clearLocalPlayer();
    expect(storage.removeItem).toHaveBeenCalledWith('player-profile');
  });
});

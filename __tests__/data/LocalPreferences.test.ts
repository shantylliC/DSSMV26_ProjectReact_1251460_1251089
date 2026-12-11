/**
 * Testa as preferências persistidas de áudio e modo Deus.
 * O AsyncStorage é um mapa em memória exclusivo destes testes.
 */
jest.mock('@react-native-async-storage/async-storage', () => {
  const values = new Map<string, string>();
  const storage = {
    getItem: jest.fn(async (key: string) => values.get(key) ?? null),
    setItem: jest.fn(async (key: string, value: string) => { values.set(key, value); }),
    removeItem: jest.fn(async (key: string) => { values.delete(key); }),
  };
  return { createAsyncStorage: jest.fn(() => storage), __values: values, __storage: storage };
});
import { AudioSettingsRepository, DEFAULT_AUDIO_SETTINGS } from '../../src/data/local/AudioSettingsRepository';
import { AsyncStorageDebugModeRepository } from '../../src/data/local/AsyncStorageDebugModeRepository';

const asyncStorageMock = jest.requireMock('@react-native-async-storage/async-storage') as { __values: Map<string, string>; __storage: { getItem: jest.Mock; setItem: jest.Mock; removeItem: jest.Mock } };
const audioRepository = new AudioSettingsRepository();
const debugRepository = new AsyncStorageDebugModeRepository();
beforeEach(() => { asyncStorageMock.__values.clear(); jest.clearAllMocks(); });

describe('preferências locais', () => {
  it('inicia com áudio, música e vibração ativados', async () => {
    await expect(audioRepository.load()).resolves.toEqual(DEFAULT_AUDIO_SETTINGS);
    expect(DEFAULT_AUDIO_SETTINGS).toEqual({ soundEffectsEnabled: true, backgroundMusicEnabled: true, vibrationEnabled: true });
  });
  it('guarda e recupera as três opções de áudio juntas', async () => {
    const settings = { soundEffectsEnabled: false, backgroundMusicEnabled: true, vibrationEnabled: false };
    await audioRepository.save(settings);
    await expect(audioRepository.load()).resolves.toEqual(settings);
    expect(asyncStorageMock.__storage.setItem).toHaveBeenCalledWith('audio-settings', JSON.stringify(settings));
  });
  it('descarta preferências corrompidas e usa os valores predefinidos', async () => {
    asyncStorageMock.__values.set('audio-settings', '{broken');
    await expect(audioRepository.load()).resolves.toEqual(DEFAULT_AUDIO_SETTINGS);
    expect(asyncStorageMock.__storage.removeItem).toHaveBeenCalledWith('audio-settings');
  });
  it('persiste o modo Deus separado do perfil e inicia desligado', async () => {
    await expect(debugRepository.isGodModeEnabled()).resolves.toBe(false);
    await debugRepository.saveGodModeEnabled(true);
    await expect(debugRepository.isGodModeEnabled()).resolves.toBe(true);
    await debugRepository.saveGodModeEnabled(false);
    await expect(debugRepository.isGodModeEnabled()).resolves.toBe(false);
  });
});

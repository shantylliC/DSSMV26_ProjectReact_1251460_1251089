/**
 * AudioSettingsRepository.ts — guarda as preferências de áudio neste dispositivo.
 *
 * AudioSettingsProvider lê e grava estas opções; as Activities e componentes
 * recebem os valores pelo contexto, sem aceder diretamente ao armazenamento.
 */
import { createAsyncStorage } from '@react-native-async-storage/async-storage';

const storage = createAsyncStorage('DiceMania');
const AUDIO_SETTINGS_KEY = 'audio-settings';

/** Reúne as três opções que o jogador pode alterar nas definições. */
export interface AudioSettings {
  readonly soundEffectsEnabled: boolean;
  readonly backgroundMusicEnabled: boolean;
  readonly vibrationEnabled: boolean;
}

/** Mantém a experiência igual à versão Android: som, música e vibração ligados. */
export const DEFAULT_AUDIO_SETTINGS: AudioSettings = {
  soundEffectsEnabled: true,
  backgroundMusicEnabled: true,
  vibrationEnabled: true,
};

/** Confirma que o conteúdo local tem três valores booleanos válidos. */
function isAudioSettings(value: unknown): value is AudioSettings {
  if (typeof value !== 'object' || value === null) {
    return false;
  }

  const candidate = value as Record<string, unknown>;
  return (
    typeof candidate.soundEffectsEnabled === 'boolean' &&
    typeof candidate.backgroundMusicEnabled === 'boolean' &&
    typeof candidate.vibrationEnabled === 'boolean'
  );
}

/** Implementa a leitura e a gravação local das preferências de áudio. */
export class AudioSettingsRepository {
  /** Lê as opções guardadas ou devolve os valores predefinidos na primeira execução. */
  async load(): Promise<AudioSettings> {
    const serializedSettings = await storage.getItem(AUDIO_SETTINGS_KEY);

    if (serializedSettings === null) {
      return DEFAULT_AUDIO_SETTINGS;
    }

    try {
      const parsedSettings: unknown = JSON.parse(serializedSettings);
      return isAudioSettings(parsedSettings)
        ? parsedSettings
        : DEFAULT_AUDIO_SETTINGS;
    } catch {
      await storage.removeItem(AUDIO_SETTINGS_KEY);
      return DEFAULT_AUDIO_SETTINGS;
    }
  }

  /** Guarda as três opções juntas para evitar estados parciais no ficheiro local. */
  async save(settings: AudioSettings): Promise<void> {
    await storage.setItem(AUDIO_SETTINGS_KEY, JSON.stringify(settings));
  }
}

/** Instância partilhada pelo Provider para manter uma única origem de preferências. */
export const audioSettingsRepository = new AudioSettingsRepository();

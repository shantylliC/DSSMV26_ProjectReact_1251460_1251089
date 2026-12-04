/**
 * AudioSettingsContext.tsx — disponibiliza preferências e controla música ambiente.
 *
 * App monta este Provider; SettingsSheet altera as opções e DiceRollScreen lê-as.
 * A música só toca se estiver ligada e a aplicação estiver em primeiro plano.
 */
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { AppState } from 'react-native';
import type { PropsWithChildren } from 'react';

import {
  audioSettingsRepository,
  DEFAULT_AUDIO_SETTINGS,
} from '../data/local/AudioSettingsRepository';
import type { AudioSettings } from '../data/local/AudioSettingsRepository';
import { BackgroundMusicManager } from '../data/audio/BackgroundMusicManager';

interface AudioSettingsContextValue {
  readonly settings: AudioSettings;
  readonly isLoading: boolean;
  readonly setSoundEffectsEnabled: (enabled: boolean) => void;
  readonly setBackgroundMusicEnabled: (enabled: boolean) => void;
  readonly setVibrationEnabled: (enabled: boolean) => void;
}

const AudioSettingsContext =
  createContext<AudioSettingsContextValue | undefined>(undefined);

/** Carrega opções locais e controla o início, pausa e retoma da música. */
export function AudioSettingsProvider({ children }: PropsWithChildren) {
  const [settings, setSettings] =
    useState<AudioSettings>(DEFAULT_AUDIO_SETTINGS);
  const [isLoading, setIsLoading] = useState(true);
  const [appIsActive, setAppIsActive] = useState(
    AppState.currentState === 'active',
  );
  const settingsRef = useRef<AudioSettings>(DEFAULT_AUDIO_SETTINGS);
  const settingsLoadedRef = useRef(false);
  const saveQueueRef = useRef<Promise<void>>(Promise.resolve());
  const musicManagerRef = useRef<BackgroundMusicManager | null>(null);

  /** Restaura as opções do dispositivo antes de ativar a faixa ambiente. */
  useEffect(() => {
    let isMounted = true;

    audioSettingsRepository
      .load()
      .then(savedSettings => {
        if (isMounted) {
          settingsRef.current = savedSettings;
          setSettings(savedSettings);
        }
      })
      .catch(() => undefined)
      .finally(() => {
        if (isMounted) {
          settingsLoadedRef.current = true;
          setIsLoading(false);
        }
      });

    return () => {
      isMounted = false;
    };
  }, []);

  /** Cria um único leitor ambiente e liberta-o ao desmontar a aplicação. */
  useEffect(() => {
    const manager = new BackgroundMusicManager();
    musicManagerRef.current = manager;

    return () => {
      manager.dispose();
      musicManagerRef.current = null;
    };
  }, []);

  /** Pausa a música no background e permite retomá-la quando a app regressa. */
  useEffect(() => {
    const subscription = AppState.addEventListener('change', nextState => {
      setAppIsActive(nextState === 'active');
    });

    return () => subscription.remove();
  }, []);

  /** Liga a faixa só depois de restaurar a definição e confirmar AppState ativo. */
  useEffect(() => {
    musicManagerRef.current?.setPlaybackAllowed(
      !isLoading && appIsActive && settings.backgroundMusicEnabled,
    );
  }, [appIsActive, isLoading, settings.backgroundMusicEnabled]);

  /** Atualiza logo a interface e grava uma fotografia ordenada das opções. */
  const updateSetting = useCallback(
    (key: keyof AudioSettings, enabled: boolean) => {
      if (!settingsLoadedRef.current) {
        return;
      }

      const nextSettings = { ...settingsRef.current, [key]: enabled };
      settingsRef.current = nextSettings;
      setSettings(nextSettings);
      saveQueueRef.current = saveQueueRef.current
        .catch(() => undefined)
        .then(() => audioSettingsRepository.save(nextSettings))
        .catch(() => undefined);
    },
    [],
  );

  const setSoundEffectsEnabled = useCallback(
    (enabled: boolean) => updateSetting('soundEffectsEnabled', enabled),
    [updateSetting],
  );
  const setBackgroundMusicEnabled = useCallback(
    (enabled: boolean) => updateSetting('backgroundMusicEnabled', enabled),
    [updateSetting],
  );
  const setVibrationEnabled = useCallback(
    (enabled: boolean) => updateSetting('vibrationEnabled', enabled),
    [updateSetting],
  );

  const contextValue = useMemo<AudioSettingsContextValue>(
    () => ({
      settings,
      isLoading,
      setSoundEffectsEnabled,
      setBackgroundMusicEnabled,
      setVibrationEnabled,
    }),
    [
      isLoading,
      setBackgroundMusicEnabled,
      setSoundEffectsEnabled,
      setVibrationEnabled,
      settings,
    ],
  );

  return (
    <AudioSettingsContext.Provider value={contextValue}>
      {children}
    </AudioSettingsContext.Provider>
  );
}

/** Permite aos componentes lerem e alterarem opções sem conhecer AsyncStorage. */
export function useAudioSettings(): AudioSettingsContextValue {
  const contextValue = useContext(AudioSettingsContext);

  if (contextValue === undefined) {
    throw new Error('useAudioSettings must be used inside AudioSettingsProvider.');
  }

  return contextValue;
}

/**
 * PlayerSessionContext.tsx — coordena o perfil local durante a execução da app.
 *
 * RootNavigator lê o estado e escolhe o ecrã; LoginScreen chama login(); HomeScreen
 * chama logout(). Este Provider usa PlayerRepository para persistir dados e
 * mantém o jogador em estado React para os ecrãs atualizarem automaticamente.
 */
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import type { PropsWithChildren } from 'react';
import uuid from 'react-native-uuid';

import { playerRepository } from '../data/local/AsyncStoragePlayerRepository';
import type { Player } from '../domain/Player';
import {
  isNicknameValid,
  normalizeNickname,
} from '../domain/nicknameRules';

interface PlayerSessionContextValue {
  readonly player: Player | null;
  readonly isInitializing: boolean;
  readonly initializationFailed: boolean;
  readonly login: (nickname: string) => Promise<void>;
  readonly logout: () => Promise<void>;
  readonly retryInitialization: () => Promise<void>;
}

const PlayerSessionContext =
  createContext<PlayerSessionContextValue | undefined>(undefined);

/** Carrega o perfil guardado e fornece login/logout à árvore de ecrãs. */
export function PlayerSessionProvider({ children }: PropsWithChildren) {
  const [player, setPlayer] = useState<Player | null>(null);
  const [isInitializing, setIsInitializing] = useState(true);
  const [initializationFailed, setInitializationFailed] = useState(false);

  /** Lê o perfil guardado antes de RootNavigator escolher Login ou Home. */
  const restoreSavedPlayer = useCallback(async (): Promise<void> => {
    setIsInitializing(true);
    setInitializationFailed(false);

    try {
      const savedPlayer = await playerRepository.getLocalPlayer();
      setPlayer(savedPlayer);
    } catch {
      setInitializationFailed(true);
    } finally {
      setIsInitializing(false);
    }
  }, []);

  /** Faz a primeira leitura da memória local quando o Provider é montado. */
  useEffect(() => {
    restoreSavedPlayer().catch(() => undefined);
  }, [restoreSavedPlayer]);

  /** Cria um ID, guarda o perfil e abre Home através da mudança de estado. */
  const login = useCallback(async (nickname: string): Promise<void> => {
    const normalizedNickname = normalizeNickname(nickname);

    if (!isNicknameValid(normalizedNickname)) {
      throw new Error('The nickname is empty or longer than nine characters.');
    }

    const newPlayer: Player = {
      id: uuid.v4().toString(),
      nickname: normalizedNickname,
    };

    await playerRepository.saveLocalPlayer(newPlayer);
    setPlayer(newPlayer);
  }, []);

  /** Remove o perfil local e faz RootNavigator regressar ao Login. */
  const logout = useCallback(async (): Promise<void> => {
    await playerRepository.clearLocalPlayer();
    setPlayer(null);
  }, []);

  const contextValue = useMemo<PlayerSessionContextValue>(
    () => ({
      player,
      isInitializing,
      initializationFailed,
      login,
      logout,
      retryInitialization: restoreSavedPlayer,
    }),
    [
      player,
      isInitializing,
      initializationFailed,
      login,
      logout,
      restoreSavedPlayer,
    ],
  );

  return (
    <PlayerSessionContext.Provider value={contextValue}>
      {children}
    </PlayerSessionContext.Provider>
  );
}

/**
 * Dá acesso à sessão atual e explica claramente se faltar o respetivo Provider.
 */
export function usePlayerSession(): PlayerSessionContextValue {
  const contextValue = useContext(PlayerSessionContext);

  if (contextValue === undefined) {
    throw new Error(
      'usePlayerSession must be used inside PlayerSessionProvider.',
    );
  }

  return contextValue;
}
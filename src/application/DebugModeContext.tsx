/**
 * DebugModeContext.tsx — mantém e alterna o modo Deus da aplicação.
 *
 * HomeScreen pede a alternância após cinco toques rápidos no logo; GameRoute
 * consulta o estado para configurar a partida e o leaderboard ignora scores
 * artificiais. AsyncStorageDebugModeRepository mantém a preferência local.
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

import { debugModeRepository } from '../data/local/AsyncStorageDebugModeRepository';

interface DebugModeContextValue {
  /** Indica se a próxima partida deve usar os limites curtos de teste. */
  readonly isGodModeEnabled: boolean;
  /** Indica se a preferência local ainda está a ser lida. */
  readonly isInitializing: boolean;
  /** Alterna e persiste o modo, devolvendo o novo estado. */
  readonly toggleGodMode: () => Promise<boolean>;
}

const DebugModeContext =
  createContext<DebugModeContextValue | undefined>(undefined);

/** Carrega a preferência uma vez e fornece a mesma definição a todos os ecrãs. */
export function DebugModeProvider({ children }: PropsWithChildren) {
  const [isGodModeEnabled, setIsGodModeEnabled] = useState(false);
  const [isInitializing, setIsInitializing] = useState(true);

  /** Restaura a definição guardada; se a leitura falhar, inicia em modo normal. */
  useEffect(() => {
    let isMounted = true;

    debugModeRepository
      .isGodModeEnabled()
      .then(enabled => {
        if (isMounted) setIsGodModeEnabled(enabled);
      })
      .catch(() => {
        if (isMounted) setIsGodModeEnabled(false);
      })
      .finally(() => {
        if (isMounted) setIsInitializing(false);
      });

    return () => {
      isMounted = false;
    };
  }, []);

  /** Guarda primeiro e só depois atualiza os ecrãs com o novo estado. */
  const toggleGodMode = useCallback(async (): Promise<boolean> => {
    const nextEnabled = !isGodModeEnabled;
    await debugModeRepository.saveGodModeEnabled(nextEnabled);
    setIsGodModeEnabled(nextEnabled);
    return nextEnabled;
  }, [isGodModeEnabled]);

  const contextValue = useMemo<DebugModeContextValue>(
    () => ({ isGodModeEnabled, isInitializing, toggleGodMode }),
    [isGodModeEnabled, isInitializing, toggleGodMode],
  );

  return (
    <DebugModeContext.Provider value={contextValue}>
      {children}
    </DebugModeContext.Provider>
  );
}

/** Devolve o estado do modo ou explica se o Provider estiver em falta. */
export function useDebugMode(): DebugModeContextValue {
  const contextValue = useContext(DebugModeContext);
  if (contextValue === undefined) {
    throw new Error('useDebugMode must be used inside DebugModeProvider.');
  }
  return contextValue;
}
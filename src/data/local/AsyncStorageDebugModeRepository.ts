/**
 * AsyncStorageDebugModeRepository.ts — guarda o modo Deus neste dispositivo.
 *
 * DebugModeContext usa esta implementação para manter a preferência ativa
 * entre ecrãs e entre aberturas da aplicação, tal como a versão Android.
 */
import { createAsyncStorage } from '@react-native-async-storage/async-storage';

import type { DebugModeRepository } from '../../domain/DebugModeRepository';

const storage = createAsyncStorage('DiceMania');
const GOD_MODE_KEY = 'god-mode-enabled';

/** Adapta AsyncStorage ao contrato de persistência do modo de depuração. */
export class AsyncStorageDebugModeRepository implements DebugModeRepository {
  /** Devolve verdadeiro apenas quando a preferência local é "true". */
  async isGodModeEnabled(): Promise<boolean> {
    return (await storage.getItem(GOD_MODE_KEY)) === 'true';
  }

  /** Persiste o modo ligado/desligado sem remover o perfil do jogador. */
  async saveGodModeEnabled(enabled: boolean): Promise<void> {
    await storage.setItem(GOD_MODE_KEY, String(enabled));
  }
}

/** Instância partilhada pelo Provider durante toda a execução da app. */
export const debugModeRepository: DebugModeRepository =
  new AsyncStorageDebugModeRepository();
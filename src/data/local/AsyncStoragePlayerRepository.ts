/**
 * AsyncStoragePlayerRepository.ts — persistência local do perfil do jogador.
 *
 * Implementa PlayerRepository com AsyncStorage, uma memória simples de chave
 * e valor disponível em Android e iOS. PlayerSessionContext chama este
 * repositório; os ecrãs nunca leem nem alteram AsyncStorage diretamente.
 *
 * O conteúdo é só ID e nickname, não uma palavra-passe. O login identifica
 * localmente o jogador; não é autenticação online.
 */
import { createAsyncStorage } from '@react-native-async-storage/async-storage';

import type { Player } from '../../domain/Player';
import type { PlayerRepository } from '../../domain/PlayerRepository';

const storage = createAsyncStorage('DiceMania');
const PLAYER_PROFILE_KEY = 'player-profile';

/** Confirma que o JSON guardado tem os campos obrigatórios do perfil. */
function isStoredPlayer(value: unknown): value is Player {
  if (typeof value !== 'object' || value === null) {
    return false;
  }

  const profile = value as Record<string, unknown>;
  return (
    typeof profile.id === 'string' &&
    profile.id.length > 0 &&
    typeof profile.nickname === 'string' &&
    profile.nickname.length > 0
  );
}

/** Adapta AsyncStorage ao contrato usado pela sessão da aplicação. */
export class AsyncStoragePlayerRepository implements PlayerRepository {
  /** Grava o perfil inteiro como JSON numa única chave local. */
  async saveLocalPlayer(player: Player): Promise<void> {
    await storage.setItem(PLAYER_PROFILE_KEY, JSON.stringify(player));
  }

  /** Recupera e valida o perfil; remove JSON estragado em vez de o usar. */
  async getLocalPlayer(): Promise<Player | null> {
    const serializedProfile = await storage.getItem(PLAYER_PROFILE_KEY);

    if (serializedProfile === null) {
      return null;
    }

    let parsedProfile: unknown;
    try {
      parsedProfile = JSON.parse(serializedProfile) as unknown;
    } catch {
      await storage.removeItem(PLAYER_PROFILE_KEY);
      return null;
    }

    if (!isStoredPlayer(parsedProfile)) {
      await storage.removeItem(PLAYER_PROFILE_KEY);
      return null;
    }

    return parsedProfile;
  }

  /** Apaga só a chave do perfil, sem limpar estatísticas ou definições futuras. */
  async clearLocalPlayer(): Promise<void> {
    await storage.removeItem(PLAYER_PROFILE_KEY);
  }
}

/** Instância partilhada pelo estado de sessão para evitar recriações. */
export const playerRepository: PlayerRepository =
  new AsyncStoragePlayerRepository();
/**
 * PlayerRepository.ts — contrato para ler, guardar e remover um perfil local.
 *
 * PlayerSessionContext depende desta interface; AsyncStoragePlayerRepository
 * implementa-a. Os ecrãs não precisam de conhecer a biblioteca de persistência.
 */
import type { Player } from './Player';

export interface PlayerRepository {
  /** Lê o perfil; devolve null quando ainda não existe jogador guardado. */
  getLocalPlayer(): Promise<Player | null>;

  /** Guarda o ID e o nickname do perfil local. */
  saveLocalPlayer(player: Player): Promise<void>;

  /** Remove apenas o perfil, sem apagar outros dados da aplicação. */
  clearLocalPlayer(): Promise<void>;
}
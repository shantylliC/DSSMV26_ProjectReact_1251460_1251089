/**
 * DebugModeRepository.ts — contrato para guardar o modo Deus localmente.
 *
 * DebugModeContext lê e altera esta preferência; a camada data escolhe onde
 * ela fica guardada, sem acoplar o estado React ao AsyncStorage.
 */
export interface DebugModeRepository {
  /** Lê se o modo Deus está ativo nesta instalação da aplicação. */
  isGodModeEnabled(): Promise<boolean>;
  /** Guarda o estado do modo para o reutilizar ao abrir a app novamente. */
  saveGodModeEnabled(enabled: boolean): Promise<void>;
}
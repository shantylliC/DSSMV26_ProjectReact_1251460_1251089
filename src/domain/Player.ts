/**
 * Player.ts — modelo de domínio do perfil local do jogador.
 *
 * É usado pelo repositório local, pelo estado de sessão e pelos ecrãs Login e
 * Home. Guarda apenas identidade (ID e nickname); pontuação e streak pertencem
 * às estatísticas da partida, que serão ligadas numa etapa posterior.
 */
export interface Player {
  readonly id: string;
  readonly nickname: string;
}
/**
 * nicknameRules.ts — regras do domínio para normalizar e validar nicknames.
 *
 * LoginScreen usa estas funções antes de chamar a sessão; PlayerSessionContext
 * repete a validação como proteção para chamadas futuras. O limite de nove
 * caracteres corresponde à MainActivity Android.
 */
export const MAX_NICKNAME_LENGTH = 9;

/** Remove espaços no início e no fim, como trim() na MainActivity. */
export function normalizeNickname(value: string): string {
  return value.trim();
}

/** Aceita nicknames não vazios e com, no máximo, nove caracteres. */
export function isNicknameValid(value: string): boolean {
  const normalizedNickname = normalizeNickname(value);
  return (
    normalizedNickname.length > 0 &&
    normalizedNickname.length <= MAX_NICKNAME_LENGTH
  );
}
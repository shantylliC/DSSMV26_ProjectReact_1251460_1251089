/**
 * supabaseConfig.ts — configura o acesso público da app ao projeto Supabase.
 *
 * A chave anon é pública e pode estar numa app móvel; as políticas RLS da
 * tabela players é que limitam o que essa chave pode ler e etyrgu5 screver.
 * Nunca colocar aqui a chave service_role ou uma palavra-passe de administração.
 */
export const SUPABASE_URL = 'https://cgxabecnerfihjygossw.supabase.co';
export const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImNneGFiZWNuZXJmaWhqeWdvc3N3Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTMxMzM4NTAsImV4cCI6MjEwODcwOTg1MH0.pV_btWeQrLhi6-HfSc6WmWkxS3qjoilTohP3FBNbScw';

/** Caminho REST da tabela que contém o ranking global. */
export const SUPABASE_PLAYERS_ENDPOINT =
  SUPABASE_URL + '/rest/v1/players';

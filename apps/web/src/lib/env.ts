export type StorageMode = 'supabase' | 'local';

export function getStorageMode(): StorageMode {
  const explicit = process.env.STORAGE_MODE?.toLowerCase();
  if (explicit === 'supabase') return 'supabase';
  if (explicit === 'local') return 'local';

  // Auto-detect: use Supabase when full credentials are present
  if (
    process.env.NEXT_PUBLIC_SUPABASE_URL &&
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY &&
    process.env.DATABASE_URL
  ) {
    return 'supabase';
  }
  return 'local';
}

export function isPrivateAccessOnly(): boolean {
  const v = process.env.PRIVATE_ACCESS_ONLY?.toLowerCase();
  if (v === 'false' || v === '0') return false;
  return true;
}

export function getEnvAllowedEmails(): string[] {
  return (process.env.ALLOWED_EMAILS ?? '')
    .split(',')
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean);
}

export function getEnvAdminEmails(): string[] {
  return (process.env.ADMIN_EMAILS ?? '')
    .split(',')
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean);
}

export function getLocalAuthSecret(): string {
  return (
    process.env.LOCAL_AUTH_SECRET ??
    'dev-only-local-auth-secret-psicotecnicos-tragsa-pro-32chars'
  );
}

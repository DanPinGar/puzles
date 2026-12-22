import crypto from 'node:crypto';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { getLocalAuthSecret, getStorageMode } from '@/lib/env';
import { getRepository, type UserProfile } from '@/lib/repository';
import { createSupabaseServerClient } from './supabase-server';

const LOCAL_COOKIE_NAME = 'psico_local_session';
const SESSION_MAX_AGE_SECONDS = 60 * 60 * 24 * 14; // 14 days

function signToken(payload: string): string {
  const sig = crypto.createHmac('sha256', getLocalAuthSecret()).update(payload).digest('base64url');
  return `${payload}.${sig}`;
}

function verifyToken(token: string): string | null {
  const dot = token.lastIndexOf('.');
  if (dot <= 0) return null;
  const payload = token.slice(0, dot);
  const sig = token.slice(dot + 1);
  const expected = crypto.createHmac('sha256', getLocalAuthSecret()).update(payload).digest('base64url');
  const a = Buffer.from(sig);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
  return payload;
}

export async function setLocalSessionCookie(userId: string): Promise<void> {
  const cookieStore = await cookies();
  const exp = Math.floor(Date.now() / 1000) + SESSION_MAX_AGE_SECONDS;
  const payload = Buffer.from(JSON.stringify({ uid: userId, exp })).toString('base64url');
  const token = signToken(payload);

  cookieStore.set(LOCAL_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: SESSION_MAX_AGE_SECONDS,
  });
}

export async function clearLocalSessionCookie(): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.delete(LOCAL_COOKIE_NAME);
}

export async function getCurrentUser(): Promise<UserProfile | null> {
  const mode = getStorageMode();
  const repo = getRepository();

  if (mode === 'supabase') {
    try {
      const supabase = await createSupabaseServerClient();
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user || !user.email) return null;

      const authCheck = await repo.isEmailAuthorized(user.email);
      if (!authCheck.allowed) return null;

      const existing = await repo.getProfileById(user.id);
      if (existing) return existing;

      const displayName =
        (typeof user.user_metadata?.display_name === 'string' && user.user_metadata.display_name) ||
        user.email.split('@')[0] ||
        'Opositor';

      return await repo.upsertProfile({
        id: user.id,
        email: user.email,
        displayName,
        role: authCheck.role,
      });
    } catch {
      return null;
    }
  }

  // Local mode
  const cookieStore = await cookies();
  const raw = cookieStore.get(LOCAL_COOKIE_NAME)?.value;
  if (!raw) return null;
  const payload = verifyToken(raw);
  if (!payload) return null;

  try {
    const parsed = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8')) as {
      uid?: string;
      exp?: number;
    };
    if (!parsed.uid || !parsed.exp || parsed.exp < Math.floor(Date.now() / 1000)) {
      return null;
    }
    return await repo.getProfileById(parsed.uid);
  } catch {
    return null;
  }
}

export async function requireUser(): Promise<UserProfile> {
  const user = await getCurrentUser();
  if (!user) {
    redirect('/login');
  }
  return user;
}

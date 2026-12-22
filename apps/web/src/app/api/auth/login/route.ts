import { NextResponse } from 'next/server';
import { z } from 'zod';
import { getStorageMode } from '@/lib/env';
import { getLocalRepository, getRepository } from '@/lib/repository';
import { createSupabaseServerClient } from '@/lib/auth/supabase-server';
import { setLocalSessionCookie } from '@/lib/auth/session';

const loginSchema = z.object({
  email: z.string().trim().min(2, 'Introduce tu usuario o correo.'),
  password: z.string().min(4, 'La contraseña debe tener al menos 4 caracteres.'),
});

function normalizeIdentifierToEmail(raw: string): string {
  const clean = raw.toLowerCase().trim();
  return clean.includes('@') ? clean : `${clean}@psicotragsa.local`;
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const parsed = loginSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.issues[0]?.message ?? 'Datos inválidos' }, { status: 400 });
    }

    const email = normalizeIdentifierToEmail(parsed.data.email);
    const password = parsed.data.password;
    const repo = getRepository();

    const access = await repo.isEmailAuthorized(email);
    if (!access.allowed) {
      return NextResponse.json(
        { error: 'Este usuario no está autorizado en esta instancia privada.' },
        { status: 403 },
      );
    }

    if (getStorageMode() === 'supabase') {
      const supabase = await createSupabaseServerClient();
      const { data, error } = await supabase.auth.signInWithPassword({ email, password });
      if (error || !data.user) {
        return NextResponse.json({ error: 'Usuario o contraseña incorrectos.' }, { status: 401 });
      }
      const displayName =
        (typeof data.user.user_metadata?.display_name === 'string' && data.user.user_metadata.display_name) ||
        email.split('@')[0] ||
        'Opositor';
      const profile = await repo.upsertProfile({
        id: data.user.id,
        email,
        displayName,
        role: access.role,
      });
      return NextResponse.json({ user: profile });
    }

    // Local mode
    const localRepo = getLocalRepository();
    const user = await localRepo.authenticateLocal(email, password);
    if (!user) {
      return NextResponse.json({ error: 'Usuario o contraseña incorrectos.' }, { status: 401 });
    }
    await setLocalSessionCookie(user.id);
    return NextResponse.json({ user });
  } catch (err) {
    console.error('Login error:', err);
    return NextResponse.json({ error: 'Error al iniciar sesión.' }, { status: 500 });
  }
}

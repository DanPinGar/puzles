import { NextResponse } from 'next/server';
import { z } from 'zod';
import { getStorageMode } from '@/lib/env';
import { getLocalRepository, getRepository } from '@/lib/repository';
import { createSupabaseServerClient } from '@/lib/auth/supabase-server';
import { setLocalSessionCookie } from '@/lib/auth/session';

const loginSchema = z.object({
  email: z.string().email('Introduce un correo electrónico válido.'),
  password: z.string().min(6, 'La contraseña debe tener al menos 6 caracteres.'),
});

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const parsed = loginSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.issues[0]?.message ?? 'Datos inválidos' }, { status: 400 });
    }

    const email = parsed.data.email.toLowerCase().trim();
    const password = parsed.data.password;
    const repo = getRepository();

    const access = await repo.isEmailAuthorized(email);
    if (!access.allowed) {
      return NextResponse.json(
        { error: 'Este correo no está autorizado en esta instancia privada. Solicita acceso al administrador.' },
        { status: 403 },
      );
    }

    if (getStorageMode() === 'supabase') {
      const supabase = await createSupabaseServerClient();
      const { data, error } = await supabase.auth.signInWithPassword({ email, password });
      if (error || !data.user) {
        return NextResponse.json({ error: 'Correo o contraseña incorrectos.' }, { status: 401 });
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
      return NextResponse.json({ error: 'Correo o contraseña incorrectos.' }, { status: 401 });
    }
    await setLocalSessionCookie(user.id);
    return NextResponse.json({ user });
  } catch (err) {
    console.error('Login error:', err);
    return NextResponse.json({ error: 'Error al iniciar sesión.' }, { status: 500 });
  }
}

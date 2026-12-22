import { NextResponse } from 'next/server';
import { z } from 'zod';
import { getStorageMode } from '@/lib/env';
import { getLocalRepository, getRepository } from '@/lib/repository';
import { createSupabaseServerClient } from '@/lib/auth/supabase-server';
import { setLocalSessionCookie } from '@/lib/auth/session';

const registerSchema = z.object({
  email: z.string().email('Introduce un correo electrónico válido.'),
  password: z.string().min(6, 'La contraseña debe tener al menos 6 caracteres.'),
  displayName: z.string().min(2, 'Introduce tu nombre (mínimo 2 caracteres).').max(60),
});

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const parsed = registerSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.issues[0]?.message ?? 'Datos inválidos' }, { status: 400 });
    }

    const email = parsed.data.email.toLowerCase().trim();
    const { password, displayName } = parsed.data;
    const repo = getRepository();

    const access = await repo.isEmailAuthorized(email);
    if (!access.allowed) {
      return NextResponse.json(
        { error: 'Acceso restringido: este correo no figura en la lista de opositores autorizados.' },
        { status: 403 },
      );
    }

    if (getStorageMode() === 'supabase') {
      const supabase = await createSupabaseServerClient();
      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: {
          data: { display_name: displayName.trim() },
        },
      });
      if (error || !data.user) {
        return NextResponse.json({ error: error?.message ?? 'No se pudo crear la cuenta.' }, { status: 400 });
      }
      const profile = await repo.upsertProfile({
        id: data.user.id,
        email,
        displayName: displayName.trim(),
        role: access.role,
      });
      return NextResponse.json({
        user: profile,
        requiresEmailConfirmation: !data.session,
      });
    }

    // Local mode
    const localRepo = getLocalRepository();
    const user = await localRepo.registerLocal(email, password, displayName, access.role);
    await setLocalSessionCookie(user.id);
    return NextResponse.json({ user, requiresEmailConfirmation: false });
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Error al registrar la cuenta.';
    return NextResponse.json({ error: msg }, { status: 400 });
  }
}

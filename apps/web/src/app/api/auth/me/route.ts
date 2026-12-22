import { NextResponse } from 'next/server';
import { z } from 'zod';
import { getCurrentUser } from '@/lib/auth/session';
import { getRepository } from '@/lib/repository';

const patchPrefsSchema = z.object({
  displayName: z.string().min(2).max(60).optional(),
  preferredFontSize: z.enum(['sm', 'md', 'lg']).optional(),
  targetExamDate: z.string().max(20).nullable().optional(),
});

export async function GET() {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ user: null }, { status: 401 });
  return NextResponse.json({ user });
}

export async function PATCH(request: Request) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: 'No autenticado' }, { status: 401 });

  const body = await request.json();
  const parsed = patchPrefsSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: 'Preferencias inválidas' }, { status: 400 });
  }

  const repo = getRepository();
  const updated = await repo.updateProfilePreferences(user.id, parsed.data);
  return NextResponse.json({ user: updated });
}

import { NextResponse } from 'next/server';
import { z } from 'zod';
import { TRAGSA_COMPETENCY_TRIADS } from '@psico/engine';
import { getCurrentUser } from '@/lib/auth/session';
import { getRepository } from '@/lib/repository';

const createCompSchema = z.object({
  preset: z.enum(['official_60', 'practice_24']),
});

export async function GET() {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: 'No autenticado' }, { status: 401 });

  const repo = getRepository();
  const sessions = await repo.listCompetencySessions(user.id, 30);
  return NextResponse.json({ sessions });
}

export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: 'No autenticado' }, { status: 401 });

  const body = await request.json();
  const parsed = createCompSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: 'Modalidad competencial inválida' }, { status: 400 });
  }

  const isOfficial = parsed.data.preset === 'official_60';
  const blockCount = isOfficial ? TRAGSA_COMPETENCY_TRIADS.length : 24;
  const durationSeconds = isOfficial ? 90 * 60 : 35 * 60;
  const title = isOfficial
    ? 'Prueba Competencial Completa Tragsa (60 bloques)'
    : 'Entrenamiento Competencial con Control de Consistencia (24 bloques)';

  const repo = getRepository();
  const session = await repo.createCompetencySession({
    userId: user.id,
    title,
    blockCount,
    durationSeconds,
  });

  return NextResponse.json({ session });
}

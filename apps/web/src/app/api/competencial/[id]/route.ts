import { NextResponse } from 'next/server';
import { z } from 'zod';
import { evaluateCompetencyTest, TRAGSA_COMPETENCY_TRIADS } from '@psico/engine';
import { getCurrentUser } from '@/lib/auth/session';
import { getRepository } from '@/lib/repository';

const answersSchema = z.object({
  answers: z.array(
    z.object({
      triadId: z.string(),
      mostId: z.enum(['A', 'B', 'C']),
      leastId: z.enum(['A', 'B', 'C']),
    }),
  ),
  elapsedSeconds: z.number().int().min(0),
});

export async function GET(_request: Request, context: { params: Promise<{ id: string }> }) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: 'No autenticado' }, { status: 401 });

  const { id } = await context.params;
  const repo = getRepository();
  const session = await repo.getCompetencySession(id, user.id);
  if (!session) return NextResponse.json({ error: 'Sesión no encontrada' }, { status: 404 });

  const triads = TRAGSA_COMPETENCY_TRIADS.slice(0, session.blockCount).map((t) => ({
    id: t.id,
    blockNumber: t.blockNumber,
    contextTag: t.contextTag,
    statements: t.statements.map((s) => ({
      id: s.id,
      text: s.text,
    })),
  }));

  return NextResponse.json({ session, triads });
}

export async function PATCH(request: Request, context: { params: Promise<{ id: string }> }) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: 'No autenticado' }, { status: 401 });

  const { id } = await context.params;
  const body = await request.json();
  const parsed = answersSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: 'Respuestas inválidas' }, { status: 400 });
  }

  const repo = getRepository();
  const updated = await repo.saveCompetencyProgress(id, user.id, parsed.data.answers, parsed.data.elapsedSeconds);
  if (!updated) return NextResponse.json({ error: 'Sesión no encontrada' }, { status: 404 });
  return NextResponse.json({ ok: true });
}

export async function POST(request: Request, context: { params: Promise<{ id: string }> }) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: 'No autenticado' }, { status: 401 });

  const { id } = await context.params;
  const body = await request.json();
  const parsed = answersSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: 'Respuestas inválidas' }, { status: 400 });
  }

  const repo = getRepository();
  const session = await repo.getCompetencySession(id, user.id);
  if (!session) return NextResponse.json({ error: 'Sesión no encontrada' }, { status: 404 });

  const triads = TRAGSA_COMPETENCY_TRIADS.slice(0, session.blockCount);
  const result = evaluateCompetencyTest(triads, parsed.data.answers);

  const completed = await repo.completeCompetencySession(
    id,
    user.id,
    parsed.data.answers,
    parsed.data.elapsedSeconds,
    result,
  );

  return NextResponse.json({ session: completed, result });
}

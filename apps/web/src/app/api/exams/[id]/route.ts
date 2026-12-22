import { NextResponse } from 'next/server';
import { z } from 'zod';
import { toPublicQuestion } from '@psico/engine';
import { getCurrentUser } from '@/lib/auth/session';
import { getRepository } from '@/lib/repository';

const saveProgressSchema = z.object({
  answers: z.array(
    z.object({
      questionId: z.string(),
      selectedOptionId: z.enum(['a', 'b', 'c', 'd']).nullable(),
      timeSpentSeconds: z.number().min(0).optional(),
    }),
  ),
  elapsedSeconds: z.number().int().min(0),
});

export async function GET(_request: Request, context: { params: Promise<{ id: string }> }) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: 'No autenticado' }, { status: 401 });

  const { id } = await context.params;
  const repo = getRepository();
  const [session, stats] = await Promise.all([
    repo.getExamSession(id, user.id),
    repo.listUserQuestionStats(user.id),
  ]);

  if (!session) {
    return NextResponse.json({ error: 'Examen no encontrado' }, { status: 404 });
  }

  const favoriteIds = stats.filter((s) => s.isFavorite).map((s) => s.questionId);

  if (session.status === 'in_progress') {
    return NextResponse.json({
      session: {
        ...session,
        questions: session.questions.map(toPublicQuestion),
      },
      favoriteIds,
    });
  }

  return NextResponse.json({
    session,
    favoriteIds,
  });
}

export async function PATCH(request: Request, context: { params: Promise<{ id: string }> }) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: 'No autenticado' }, { status: 401 });

  const { id } = await context.params;
  const body = await request.json();
  const parsed = saveProgressSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: 'Datos de progreso inválidos' }, { status: 400 });
  }

  const repo = getRepository();
  const updated = await repo.saveExamProgress(id, user.id, parsed.data.answers, parsed.data.elapsedSeconds);
  if (!updated) {
    return NextResponse.json({ error: 'Sesión no encontrada o ya finalizada' }, { status: 404 });
  }

  return NextResponse.json({ ok: true, elapsedSeconds: updated.elapsedSeconds });
}

export async function DELETE(_request: Request, context: { params: Promise<{ id: string }> }) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: 'No autenticado' }, { status: 401 });

  const { id } = await context.params;
  const repo = getRepository();
  await repo.deleteExamSession(id, user.id);
  return NextResponse.json({ ok: true });
}

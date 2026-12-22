import { NextResponse } from 'next/server';
import { z } from 'zod';
import { gradeExam } from '@psico/engine';
import { getCurrentUser } from '@/lib/auth/session';
import { getRepository } from '@/lib/repository';

const submitSchema = z.object({
  answers: z.array(
    z.object({
      questionId: z.string(),
      selectedOptionId: z.enum(['a', 'b', 'c', 'd']).nullable(),
      timeSpentSeconds: z.number().min(0).optional(),
    }),
  ),
  elapsedSeconds: z.number().int().min(0),
});

export async function POST(request: Request, context: { params: Promise<{ id: string }> }) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: 'No autenticado' }, { status: 401 });

  const { id } = await context.params;
  const body = await request.json();
  const parsed = submitSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: 'Formato de respuestas inválido' }, { status: 400 });
  }

  const repo = getRepository();
  const session = await repo.getExamSession(id, user.id);
  if (!session) {
    return NextResponse.json({ error: 'Examen no encontrado' }, { status: 404 });
  }

  if (session.status === 'completed') {
    return NextResponse.json({ session });
  }

  const { results, summary } = gradeExam(
    session.questions,
    parsed.data.answers,
    session.penaltyMode,
    parsed.data.elapsedSeconds,
  );

  const completed = await repo.completeExamSession(
    id,
    user.id,
    parsed.data.answers,
    parsed.data.elapsedSeconds,
    summary,
  );

  await repo.recordQuestionOutcomes(
    user.id,
    results.map((r) => ({ question: r.question, status: r.status })),
  );

  return NextResponse.json({ session: completed, summary });
}

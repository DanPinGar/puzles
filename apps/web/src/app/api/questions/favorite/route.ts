import { NextResponse } from 'next/server';
import { z } from 'zod';
import { resolveQuestionById } from '@psico/engine';
import { getCurrentUser } from '@/lib/auth/session';
import { getRepository } from '@/lib/repository';

const favoriteSchema = z.object({
  questionId: z.string().min(1),
  sessionId: z.string().optional(),
});

export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: 'No autenticado' }, { status: 401 });

  const body = await request.json();
  const parsed = favoriteSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: 'Solicitud inválida' }, { status: 400 });
  }

  const repo = getRepository();
  let question = resolveQuestionById(parsed.data.questionId);

  if (!question && parsed.data.sessionId) {
    const session = await repo.getExamSession(parsed.data.sessionId, user.id);
    question = session?.questions.find((q) => q.id === parsed.data.questionId);
  }

  if (!question) {
    const stats = await repo.listUserQuestionStats(user.id);
    question = stats.find((s) => s.questionId === parsed.data.questionId)?.questionSnapshot;
  }

  if (!question) {
    return NextResponse.json({ error: 'Pregunta no encontrada' }, { status: 404 });
  }

  const result = await repo.toggleFavorite(user.id, question);
  return NextResponse.json(result);
}

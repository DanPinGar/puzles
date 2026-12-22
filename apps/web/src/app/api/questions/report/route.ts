import { NextResponse } from 'next/server';
import { z } from 'zod';
import { resolveQuestionById } from '@psico/engine';
import { getCurrentUser } from '@/lib/auth/session';
import { getRepository } from '@/lib/repository';

const reportSchema = z.object({
  questionId: z.string().min(1),
  sessionId: z.string().optional(),
  reason: z.enum([
    'respuesta_incorrecta',
    'enunciado_confuso',
    'error_ortografico',
    'grafico_defectuoso',
    'otro',
  ]),
  comment: z.string().max(600).optional(),
});

export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: 'No autenticado' }, { status: 401 });

  const body = await request.json();
  const parsed = reportSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: 'Datos de reporte inválidos' }, { status: 400 });
  }

  const repo = getRepository();
  let question = resolveQuestionById(parsed.data.questionId);

  if (!question && parsed.data.sessionId) {
    const session = await repo.getExamSession(parsed.data.sessionId, user.id);
    question = session?.questions.find((q) => q.id === parsed.data.questionId);
  }

  if (!question) {
    return NextResponse.json({ error: 'Pregunta no encontrada' }, { status: 404 });
  }

  const report = await repo.createQuestionReport({
    userId: user.id,
    question,
    reason: parsed.data.reason,
    comment: parsed.data.comment,
  });

  return NextResponse.json({ report });
}

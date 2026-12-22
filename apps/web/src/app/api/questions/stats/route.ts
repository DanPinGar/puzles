import { NextResponse } from 'next/server';
import { z } from 'zod';
import { getCurrentUser } from '@/lib/auth/session';
import { getRepository } from '@/lib/repository';

const markReviewedSchema = z.object({
  questionId: z.string().min(1),
});

export async function GET() {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: 'No autenticado' }, { status: 401 });

  const repo = getRepository();
  const stats = await repo.listUserQuestionStats(user.id);

  return NextResponse.json({
    mistakes: stats.filter((s) => s.needsReview),
    favorites: stats.filter((s) => s.isFavorite),
    totalTracked: stats.length,
  });
}

export async function PATCH(request: Request) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: 'No autenticado' }, { status: 401 });

  const body = await request.json();
  const parsed = markReviewedSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: 'Solicitud inválida' }, { status: 400 });
  }

  const repo = getRepository();
  await repo.markReviewed(user.id, parsed.data.questionId);
  return NextResponse.json({ ok: true });
}

import crypto from 'node:crypto';
import { NextResponse } from 'next/server';
import { z } from 'zod';
import {
  assembleExamQuestions,
  toPublicQuestion,
  type CategoryId,
  type Difficulty,
  type ExamConfig,
  type SubcategoryId,
} from '@psico/engine';
import { getCurrentUser } from '@/lib/auth/session';
import { getRepository } from '@/lib/repository';

const createExamSchema = z.object({
  mode: z.enum([
    'general_classic',
    'tragsa_simulacro',
    'category_practice',
    'mistakes_review',
    'favorites_review',
    'custom',
  ]),
  title: z.string().min(2).max(120),
  questionCount: z.number().int().min(1).max(100),
  durationSeconds: z.number().int().min(60).max(7200),
  penaltyMode: z.enum(['none', 'quarter', 'third', 'half']).default('none'),
  categories: z.array(z.string()).optional(),
  subcategories: z.array(z.string()).optional(),
  difficulty: z.union([z.literal('mixed'), z.literal(1), z.literal(2), z.literal(3)]).default('mixed'),
  seed: z.string().max(80).optional(),
});

export async function GET() {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: 'No autenticado' }, { status: 401 });

  const repo = getRepository();
  const sessions = await repo.listExamSessions(user.id, 50);

  // Strip heavy question snapshots from list payload
  const items = sessions.map((s) => ({
    id: s.id,
    mode: s.mode,
    title: s.title,
    penaltyMode: s.penaltyMode,
    status: s.status,
    durationSeconds: s.durationSeconds,
    elapsedSeconds: s.elapsedSeconds,
    totalQuestions: s.totalQuestions,
    correctCount: s.correctCount,
    wrongCount: s.wrongCount,
    unansweredCount: s.unansweredCount,
    netPoints: s.netPoints,
    scoreOver10: s.scoreOver10,
    startedAt: s.startedAt,
    completedAt: s.completedAt,
  }));

  return NextResponse.json({ sessions: items });
}

export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: 'No autenticado' }, { status: 401 });

  try {
    const body = await request.json();
    const parsed = createExamSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? 'Configuración de examen inválida' },
        { status: 400 },
      );
    }

    const repo = getRepository();
    const seed = parsed.data.seed?.trim() || crypto.randomBytes(6).toString('hex');

    const config: ExamConfig = {
      mode: parsed.data.mode,
      title: parsed.data.title,
      questionCount: parsed.data.questionCount,
      durationSeconds: parsed.data.durationSeconds,
      penaltyMode: parsed.data.penaltyMode,
      categories: parsed.data.categories as CategoryId[] | undefined,
      subcategories: parsed.data.subcategories as SubcategoryId[] | undefined,
      difficulty: parsed.data.difficulty as Difficulty | 'mixed',
      seed,
    };

    const [seenIds, extraCurated, userStats] = await Promise.all([
      repo.getSeenQuestionIds(user.id),
      repo.listExtraCuratedQuestions().catch(() => []),
      parsed.data.mode === 'mistakes_review' || parsed.data.mode === 'favorites_review'
        ? repo.listUserQuestionStats(user.id)
        : Promise.resolve([]),
    ]);

    let priorityQuestions = undefined;
    if (parsed.data.mode === 'mistakes_review') {
      priorityQuestions = userStats.filter((s) => s.needsReview).map((s) => s.questionSnapshot);
      if (priorityQuestions.length === 0) {
        return NextResponse.json(
          { error: '¡Genial! No tienes fallos pendientes de repasar ahora mismo.' },
          { status: 400 },
        );
      }
    } else if (parsed.data.mode === 'favorites_review') {
      priorityQuestions = userStats.filter((s) => s.isFavorite).map((s) => s.questionSnapshot);
      if (priorityQuestions.length === 0) {
        return NextResponse.json(
          { error: 'Todavía no has marcado ninguna pregunta como favorita (♡).' },
          { status: 400 },
        );
      }
    }

    const questions = assembleExamQuestions(config, {
      excludeIds: seenIds,
      extraCuratedQuestions: extraCurated,
      priorityQuestions,
    });

    if (questions.length === 0) {
      return NextResponse.json(
        { error: 'No se encontraron preguntas para los filtros seleccionados.' },
        { status: 400 },
      );
    }

    const session = await repo.createExamSession({
      userId: user.id,
      config,
      seed,
      questions,
    });

    return NextResponse.json({
      session: {
        id: session.id,
        title: session.title,
        mode: session.mode,
        penaltyMode: session.penaltyMode,
        durationSeconds: session.durationSeconds,
        elapsedSeconds: session.elapsedSeconds,
        status: session.status,
        questions: session.questions.map(toPublicQuestion),
        answers: session.answers,
      },
    });
  } catch (err) {
    console.error('Create exam error:', err);
    return NextResponse.json({ error: 'Error al generar el simulacro.' }, { status: 500 });
  }
}

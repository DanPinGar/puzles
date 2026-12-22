import React from 'react';
import { notFound } from 'next/navigation';
import { gradeExam, toPublicQuestion } from '@psico/engine';
import { requireUser } from '@/lib/auth/session';
import { getRepository } from '@/lib/repository';
import { ExamRunner } from '@/components/exam/ExamRunner';
import { ExamReview } from '@/components/exam/ExamReview';

export default async function ExamSessionPage(context: { params: Promise<{ id: string }> }) {
  const user = await requireUser();
  const { id } = await context.params;
  const repo = getRepository();

  const [session, stats] = await Promise.all([
    repo.getExamSession(id, user.id),
    repo.listUserQuestionStats(user.id),
  ]);

  if (!session) {
    notFound();
  }

  const favoriteIds = stats.filter((s) => s.isFavorite).map((s) => s.questionId);

  if (session.status === 'in_progress') {
    return (
      <ExamRunner
        sessionId={session.id}
        title={session.title}
        penaltyMode={session.penaltyMode}
        durationSeconds={session.durationSeconds}
        initialElapsedSeconds={session.elapsedSeconds}
        questions={session.questions.map(toPublicQuestion)}
        initialAnswers={session.answers}
        initialFavoriteIds={favoriteIds}
        initialFontSize={user.preferredFontSize}
      />
    );
  }

  const summary =
    session.summary ??
    gradeExam(session.questions, session.answers, session.penaltyMode, session.elapsedSeconds).summary;

  return (
    <ExamReview
      sessionId={session.id}
      title={session.title}
      penaltyMode={session.penaltyMode}
      questions={session.questions}
      answers={session.answers}
      summary={summary}
      initialFavoriteIds={favoriteIds}
    />
  );
}

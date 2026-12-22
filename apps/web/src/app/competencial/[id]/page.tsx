import React from 'react';
import { notFound } from 'next/navigation';
import { evaluateCompetencyTest, TRAGSA_COMPETENCY_TRIADS } from '@psico/engine';
import { requireUser } from '@/lib/auth/session';
import { getRepository } from '@/lib/repository';
import { CompetencyRunner } from '@/components/competencial/CompetencyRunner';
import { CompetencyReport } from '@/components/competencial/CompetencyReport';

export default async function CompetencySessionPage(context: { params: Promise<{ id: string }> }) {
  const user = await requireUser();
  const { id } = await context.params;
  const repo = getRepository();

  const session = await repo.getCompetencySession(id, user.id);
  if (!session) {
    notFound();
  }

  const triads = TRAGSA_COMPETENCY_TRIADS.slice(0, session.blockCount);

  if (session.status === 'in_progress') {
    return (
      <CompetencyRunner
        sessionId={session.id}
        title={session.title}
        durationSeconds={session.durationSeconds}
        initialElapsedSeconds={session.elapsedSeconds}
        triads={triads.map((t) => ({
          id: t.id,
          blockNumber: t.blockNumber,
          contextTag: t.contextTag,
          statements: t.statements.map((s) => ({ id: s.id, text: s.text })),
        }))}
        initialAnswers={session.answers}
      />
    );
  }

  const result = session.result ?? evaluateCompetencyTest(triads, session.answers);
  return <CompetencyReport title={session.title} elapsedSeconds={session.elapsedSeconds} result={result} />;
}

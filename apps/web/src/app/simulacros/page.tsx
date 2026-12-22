import React from 'react';
import { requireUser } from '@/lib/auth/session';
import { getRepository } from '@/lib/repository';
import { AppShell } from '@/components/layout/AppShell';
import { ExamLauncher } from '@/components/exam/ExamLauncher';

export default async function SimulacrosPage() {
  const user = await requireUser();
  const repo = getRepository();
  const stats = await repo.listUserQuestionStats(user.id);
  const mistakesCount = stats.filter((s) => s.needsReview).length;

  return (
    <AppShell user={user} pendingMistakesCount={mistakesCount}>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-slate-900">Simulacros Generales</h1>
          <p className="mt-1 text-sm text-slate-500">
            Elige un formato predefinido (App clásica 30/20 o Tragsa 40/25 con penalización) o crea tu propio examen a
            medida.
          </p>
        </div>
        <ExamLauncher />
      </div>
    </AppShell>
  );
}

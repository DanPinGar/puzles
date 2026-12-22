import React from 'react';
import { requireUser } from '@/lib/auth/session';
import { getRepository } from '@/lib/repository';
import { AppShell } from '@/components/layout/AppShell';
import { RepasoClient } from '@/components/repaso/RepasoClient';

export default async function RepasoPage() {
  const user = await requireUser();
  const repo = getRepository();
  const stats = await repo.listUserQuestionStats(user.id);

  const mistakes = stats.filter((s) => s.needsReview);
  const favorites = stats.filter((s) => s.isFavorite);

  return (
    <AppShell user={user} pendingMistakesCount={mistakes.length}>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-slate-900">Repaso de Fallos y Favoritas</h1>
          <p className="mt-1 text-sm text-slate-500">
            Todas las preguntas falladas se acumulan aquí automáticamente hasta que las domines. También puedes repasar
            tus preguntas marcadas con ♡.
          </p>
        </div>

        <RepasoClient initialMistakes={mistakes} initialFavorites={favorites} />
      </div>
    </AppShell>
  );
}

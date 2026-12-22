import React from 'react';
import { requireUser } from '@/lib/auth/session';
import { getStorageMode, isPrivateAccessOnly } from '@/lib/env';
import { getRepository } from '@/lib/repository';
import { AppShell } from '@/components/layout/AppShell';
import { SettingsClient } from '@/components/settings/SettingsClient';

export default async function AjustesPage() {
  const user = await requireUser();
  const repo = getRepository();

  const [stats, allowedEmails, reports] = await Promise.all([
    repo.listUserQuestionStats(user.id),
    user.role === 'admin' ? repo.listAllowedEmails() : Promise.resolve([]),
    user.role === 'admin' ? repo.listQuestionReports(50) : Promise.resolve([]),
  ]);

  const mistakesCount = stats.filter((s) => s.needsReview).length;

  return (
    <AppShell user={user} pendingMistakesCount={mistakesCount}>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-slate-900">Perfil, Ajustes y Acceso</h1>
          <p className="mt-1 text-sm text-slate-500">
            Personaliza tu experiencia de estudio, fija tu fecha objetivo del examen de Tragsa y gestiona el acceso.
          </p>
        </div>

        <SettingsClient
          user={user}
          storageMode={getStorageMode()}
          isPrivateAccess={isPrivateAccessOnly()}
          initialAllowedEmails={allowedEmails}
          initialReports={reports}
        />
      </div>
    </AppShell>
  );
}

import React from 'react';
import Link from 'next/link';
import { ArrowRight, CheckCircle2, Info } from 'lucide-react';
import { COMPETENCY_LIST } from '@psico/engine';
import { requireUser } from '@/lib/auth/session';
import { getRepository } from '@/lib/repository';
import { AppShell } from '@/components/layout/AppShell';
import { CompetencyLauncher } from '@/components/competencial/CompetencyLauncher';
import { formatShortDate } from '@/lib/utils';

export default async function CompetencialPage() {
  const user = await requireUser();
  const repo = getRepository();
  const [sessions, stats] = await Promise.all([
    repo.listCompetencySessions(user.id, 20),
    repo.listUserQuestionStats(user.id),
  ]);
  const mistakesCount = stats.filter((s) => s.needsReview).length;

  return (
    <AppShell user={user} pendingMistakesCount={mistakesCount}>
      <div className="space-y-7">
        <div>
          <span className="inline-block rounded-full bg-teal-50 px-3 py-1 text-xs font-bold text-teal-800">
            Módulo Específico Grupo Tragsa · Hasta 20 puntos (Eliminatoria)
          </span>
          <h1 className="mt-2 text-2xl font-extrabold tracking-tight text-slate-900">
            Prueba Competencial (Elección Forzosa Mejor / Peor)
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            En cada bloque de 3 afirmaciones sobre conducta laboral debes elegir la que <strong>Mejor (M)</strong> y la
            que <strong>Peor (P)</strong> describe tu manera de actuar. El simulador mide tanto tu perfil en las 6
            competencias corporativas como tu <strong>consistencia interna</strong>.
          </p>
        </div>

        <CompetencyLauncher />

        {/* 6 Competencies Guide */}
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs sm:p-6">
          <div className="mb-4 flex items-center gap-2">
            <Info className="h-5 w-5 text-teal-700" />
            <h2 className="text-base font-bold text-slate-900">Competencias evaluadas y claves para Tragsa</h2>
          </div>
          <div className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
            {COMPETENCY_LIST.map((comp) => (
              <div key={comp.id} className="rounded-xl border border-slate-100 bg-slate-50/70 p-4">
                <h3 className="text-sm font-bold text-slate-900">{comp.label}</h3>
                <p className="mt-1 text-xs leading-relaxed text-slate-600">{comp.description}</p>
                <p className="mt-2 rounded-lg bg-teal-50/80 p-2 text-[11px] font-medium text-teal-900">
                  <strong>Clave:</strong> {comp.tragsaTips}
                </p>
              </div>
            ))}
          </div>
        </section>

        {/* Past Competency Sessions */}
        {sessions.length > 0 && (
          <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
            <h2 className="mb-3 text-base font-bold text-slate-900">Tus simulacros competenciales</h2>
            <div className="divide-y divide-slate-100">
              {sessions.map((s) => (
                <Link
                  key={s.id}
                  href={`/competencial/${s.id}`}
                  className="flex flex-wrap items-center justify-between gap-3 py-3 hover:bg-slate-50"
                >
                  <div className="flex items-center gap-3">
                    <CheckCircle2
                      className={`h-5 w-5 ${s.status === 'completed' ? 'text-teal-600' : 'text-amber-500'}`}
                    />
                    <div>
                      <div className="text-sm font-bold text-slate-900">{s.title}</div>
                      <div className="text-xs text-slate-500">
                        {formatShortDate(s.completedAt ?? s.startedAt)} ·{' '}
                        {s.status === 'completed'
                          ? `Consistencia ${s.consistencyIndex}% · ${s.result?.estimatedAptitude ?? ''}`
                          : 'En curso (pulsar para reanudar)'}
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 font-mono text-sm font-bold text-slate-900">
                    {s.status === 'completed' ? `${s.overallScoreOver20.toFixed(1)} / 20` : 'Reanudar'}
                    <ArrowRight className="h-4 w-4 text-slate-400" />
                  </div>
                </Link>
              ))}
            </div>
          </section>
        )}
      </div>
    </AppShell>
  );
}

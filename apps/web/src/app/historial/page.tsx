import React from 'react';
import Link from 'next/link';
import { ArrowRight, CheckCircle2, Clock, Compass } from 'lucide-react';
import { getPenaltyLabel } from '@psico/engine';
import { requireUser } from '@/lib/auth/session';
import { getRepository } from '@/lib/repository';
import { AppShell } from '@/components/layout/AppShell';
import { formatDurationMMSS, formatShortDate } from '@/lib/utils';

export default async function HistorialPage() {
  const user = await requireUser();
  const repo = getRepository();
  const [exams, compSessions, stats] = await Promise.all([
    repo.listExamSessions(user.id, 100),
    repo.listCompetencySessions(user.id, 50),
    repo.listUserQuestionStats(user.id),
  ]);
  const mistakesCount = stats.filter((s) => s.needsReview).length;

  return (
    <AppShell user={user} pendingMistakesCount={mistakesCount}>
      <div className="space-y-7">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-slate-900">Historial de Simulacros</h1>
          <p className="mt-1 text-sm text-slate-500">
            Revisa cualquier examen psicotécnico o informe competencial anterior con todas sus preguntas y
            explicaciones.
          </p>
        </div>

        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <h2 className="mb-4 text-base font-bold text-slate-900">
            Tests Psicotécnicos ({exams.length})
          </h2>

          {exams.length === 0 ? (
            <p className="py-8 text-center text-sm text-slate-500">Todavía no has realizado ningún test.</p>
          ) : (
            <div className="divide-y divide-slate-100">
              {exams.map((s) => (
                <Link
                  key={s.id}
                  href={`/examen/${s.id}`}
                  className="flex flex-wrap items-center justify-between gap-3 py-3.5 transition hover:bg-slate-50/70"
                >
                  <div className="flex items-start gap-3">
                    {s.status === 'completed' ? (
                      <CheckCircle2 className="mt-0.5 h-5 w-5 text-emerald-600" />
                    ) : (
                      <Clock className="mt-0.5 h-5 w-5 text-amber-500" />
                    )}
                    <div>
                      <div className="text-sm font-bold text-slate-900">{s.title}</div>
                      <div className="text-xs text-slate-500">
                        {formatShortDate(s.completedAt ?? s.startedAt)} · {getPenaltyLabel(s.penaltyMode)} ·{' '}
                        {formatDurationMMSS(s.elapsedSeconds)}
                      </div>
                      {s.status === 'completed' && (
                        <div className="mt-1 flex gap-3 text-xs font-semibold">
                          <span className="text-emerald-700">{s.correctCount} aciertos</span>
                          <span className="text-rose-700">{s.wrongCount} fallos</span>
                          <span className="text-amber-600">{s.unansweredCount} blancas</span>
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center gap-3">
                    {s.status === 'completed' ? (
                      <span className="font-mono text-lg font-extrabold text-slate-900">
                        {s.scoreOver10.toFixed(2)}
                        <span className="text-xs font-medium text-slate-400"> /10</span>
                      </span>
                    ) : (
                      <span className="rounded-full bg-amber-100 px-3 py-1 text-xs font-bold text-amber-800">
                        Reanudar
                      </span>
                    )}
                    <ArrowRight className="h-4 w-4 text-slate-400" />
                  </div>
                </Link>
              ))}
            </div>
          )}
        </section>

        {compSessions.length > 0 && (
          <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
            <h2 className="mb-4 flex items-center gap-2 text-base font-bold text-slate-900">
              <Compass className="h-5 w-5 text-teal-700" />
              Pruebas Competenciales Tragsa ({compSessions.length})
            </h2>
            <div className="divide-y divide-slate-100">
              {compSessions.map((c) => (
                <Link
                  key={c.id}
                  href={`/competencial/${c.id}`}
                  className="flex flex-wrap items-center justify-between gap-3 py-3 hover:bg-slate-50/70"
                >
                  <div>
                    <div className="text-sm font-bold text-slate-900">{c.title}</div>
                    <div className="text-xs text-slate-500">
                      {formatShortDate(c.completedAt ?? c.startedAt)} ·{' '}
                      {c.status === 'completed'
                        ? `Consistencia ${c.consistencyIndex}% · ${c.result?.estimatedAptitude ?? ''}`
                        : 'En curso'}
                    </div>
                  </div>
                  <div className="flex items-center gap-2 font-mono text-base font-extrabold text-slate-900">
                    {c.status === 'completed' ? `${c.overallScoreOver20.toFixed(1)} / 20` : 'Reanudar'}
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

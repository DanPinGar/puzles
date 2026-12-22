import React from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  Award,
  CheckCircle2,
  Clock,
  Compass,
  Flame,
  Heart,
  RotateCcw,
  Target,
  TrendingUp,
} from 'lucide-react';
import { EXAM_PRESETS, getCuratedBankStats } from '@psico/engine';
import { requireUser } from '@/lib/auth/session';
import { getRepository } from '@/lib/repository';
import { buildDashboardAnalytics } from '@/lib/services/analytics';
import { AppShell } from '@/components/layout/AppShell';
import { DashboardCharts } from '@/components/dashboard/DashboardCharts';
import { QuickStartButton } from '@/components/exam/QuickStartButton';
import { formatShortDate } from '@/lib/utils';

export default async function DashboardPage() {
  const user = await requireUser();
  const repo = getRepository();

  const [sessions, questionStats, compSessions] = await Promise.all([
    repo.listExamSessions(user.id, 60),
    repo.listUserQuestionStats(user.id),
    repo.listCompetencySessions(user.id, 20),
  ]);

  const analytics = buildDashboardAnalytics(sessions, questionStats, compSessions);
  const bankStats = getCuratedBankStats();
  const inProgressSession = sessions.find((s) => s.status === 'in_progress');
  const recentCompleted = sessions.filter((s) => s.status === 'completed').slice(0, 5);

  return (
    <AppShell user={user} pendingMistakesCount={analytics.pendingMistakesCount}>
      <div className="space-y-6">
        {/* Welcome Hero & Primary CTAs */}
        <section className="rounded-3xl bg-gradient-to-br from-teal-800 via-teal-700 to-blue-900 p-6 text-white shadow-md sm:p-8">
          <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-center">
            <div className="max-w-xl">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-xs font-semibold backdrop-blur">
                Banco híbrido: {bankStats.total.toLocaleString('es-ES')} curadas + 20 generadores infinitos SVG
              </span>
              <h1 className="mt-3 text-2xl font-extrabold tracking-tight sm:text-3xl">
                Hola, {user.displayName} 👋
              </h1>
              <p className="mt-1.5 text-sm leading-relaxed text-teal-50/90">
                Entrena psicotécnicos de carácter general y la prueba competencial de Tragsa desde ordenador o móvil con
                estadísticas reales de tu evolución.
              </p>
            </div>

            <div className="flex flex-wrap gap-3">
              <QuickStartButton
                mode={EXAM_PRESETS.classic_30!.mode}
                title={EXAM_PRESETS.classic_30!.title}
                questionCount={30}
                durationSeconds={20 * 60}
                penaltyMode="none"
                label="Simulacro 30 preg · 20 min"
                className="bg-white text-teal-900 hover:bg-teal-50"
              />
              <QuickStartButton
                mode={EXAM_PRESETS.tragsa_official!.mode}
                title={EXAM_PRESETS.tragsa_official!.title}
                questionCount={40}
                durationSeconds={25 * 60}
                penaltyMode="third"
                label="Simulacro Tragsa (−0,33)"
                className="border border-white/30 bg-white/15 text-white hover:bg-white/25"
              />
            </div>
          </div>

          {inProgressSession && (
            <div className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-amber-300/40 bg-amber-400/15 px-4 py-3 backdrop-blur">
              <div className="text-sm">
                <span className="font-bold text-amber-100">Simulacro en pausa:</span>{' '}
                <span>{inProgressSession.title}</span>
              </div>
              <Link
                href={`/examen/${inProgressSession.id}`}
                className="inline-flex items-center gap-1.5 rounded-xl bg-amber-400 px-3.5 py-1.5 text-xs font-bold text-slate-900 hover:bg-amber-300"
              >
                Reanudar examen <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          )}
        </section>

        {/* KPI Cards */}
        <section className="grid grid-cols-2 gap-3.5 lg:grid-cols-4">
          <div className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-xs">
            <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
              <span>Nota media</span>
              <TrendingUp className="h-4 w-4 text-teal-600" />
            </div>
            <div className="mt-2 font-mono text-2xl font-extrabold text-slate-900">
              {analytics.totalExamsCompleted > 0 ? analytics.avgScoreOver10.toFixed(2) : '—'}
              <span className="text-xs font-semibold text-slate-400"> /10</span>
            </div>
            <div className="mt-1 text-xs text-slate-500">
              Mejor nota: {analytics.bestScoreOver10 > 0 ? analytics.bestScoreOver10.toFixed(2) : '—'}
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-xs">
            <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
              <span>Precisión global</span>
              <Target className="h-4 w-4 text-blue-600" />
            </div>
            <div className="mt-2 font-mono text-2xl font-extrabold text-slate-900">
              {analytics.totalQuestionsAnswered > 0 ? `${analytics.globalAccuracyPct}%` : '—'}
            </div>
            <div className="mt-1 text-xs text-slate-500">
              {analytics.totalQuestionsAnswered} preguntas respondidas
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-xs">
            <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
              <span>Fallos a repasar</span>
              <RotateCcw className="h-4 w-4 text-rose-500" />
            </div>
            <div className="mt-2 font-mono text-2xl font-extrabold text-slate-900">
              {analytics.pendingMistakesCount}
            </div>
            <div className="mt-1 flex items-center gap-2 text-xs text-slate-500">
              <Heart className="h-3 w-3 text-rose-500" /> {analytics.favoritesCount} favoritas
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-xs">
            <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
              <span>Constancia</span>
              <Flame className="h-4 w-4 text-amber-500" />
            </div>
            <div className="mt-2 font-mono text-2xl font-extrabold text-slate-900">
              {analytics.streakDays} {analytics.streakDays === 1 ? 'día' : 'días'}
            </div>
            <div className="mt-1 flex items-center gap-1 text-xs text-slate-500">
              <Clock className="h-3 w-3" /> {analytics.totalStudyMinutes} min entrenados
            </div>
          </div>
        </section>

        {/* Charts */}
        <DashboardCharts analytics={analytics} />

        {/* Lower Grid: Weakest Subcategories + Competency Card + Recent Exams */}
        <div className="grid gap-5 lg:grid-cols-3">
          {/* Weakest Subcategories */}
          <section className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs lg:col-span-2">
            <div className="mb-4 flex items-center justify-between">
              <div>
                <h2 className="text-base font-bold text-slate-900">Subcategorías prioritarias para mejorar</h2>
                <p className="text-xs text-slate-500">Entrena directamente donde más margen de subida tienes</p>
              </div>
              <Link href="/categorias" className="text-xs font-semibold text-teal-700 hover:underline">
                Ver las 28 subcategorías →
              </Link>
            </div>

            {analytics.weakestSubcategories.length > 0 ? (
              <div className="space-y-2.5">
                {analytics.weakestSubcategories.map((sub) => (
                  <div
                    key={sub.subcategory}
                    className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-100 bg-slate-50/70 px-4 py-3"
                  >
                    <div>
                      <div className="text-sm font-bold text-slate-900">{sub.label}</div>
                      <div className="text-xs text-slate-500">
                        {sub.categoryLabel} · {sub.accuracyPct}% acierto ({sub.total} intentos)
                      </div>
                    </div>
                    <QuickStartButton
                      mode="category_practice"
                      title={`Refuerzo: ${sub.label}`}
                      subcategories={[sub.subcategory]}
                      questionCount={15}
                      durationSeconds={12 * 60}
                      penaltyMode="none"
                      label="Entrenar 15"
                      className="px-3 py-1.5 text-xs"
                    />
                  </div>
                ))}
              </div>
            ) : (
              <div className="rounded-xl border border-dashed border-slate-200 p-6 text-center text-sm text-slate-500">
                Haz un simulacro general y aquí aparecerá automáticamente tu ranking de subcategorías a reforzar.
              </div>
            )}
          </section>

          {/* Tragsa Competency Status Card */}
          <section className="flex flex-col justify-between rounded-2xl border border-teal-200/80 bg-gradient-to-b from-teal-50/70 to-white p-5 shadow-xs">
            <div>
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-teal-800">
                <Compass className="h-4 w-4" />
                Prueba Competencial Tragsa
              </div>
              <h2 className="mt-2 text-lg font-bold text-slate-900">Elección forzosa Mejor / Peor</h2>
              <p className="mt-1 text-xs leading-relaxed text-slate-600">
                Recuerda que en Tragsa esta prueba suele ser <strong>eliminatoria</strong> y puntúa hasta{' '}
                <strong>20 puntos</strong>. Entrena coherencia y consistencia en las 6 competencias corporativas.
              </p>

              {analytics.competencySummary.latestScoreOver20 !== null ? (
                <div className="mt-4 rounded-xl border border-teal-100 bg-white p-3.5">
                  <div className="flex items-center justify-between text-xs text-slate-500">
                    <span>Último simulacro</span>
                    <span className="font-bold text-teal-700">
                      Consistencia {analytics.competencySummary.latestConsistencyIndex}%
                    </span>
                  </div>
                  <div className="mt-1 font-mono text-2xl font-extrabold text-slate-900">
                    {analytics.competencySummary.latestScoreOver20.toFixed(1)}{' '}
                    <span className="text-xs font-semibold text-slate-400">/ 20</span>
                  </div>
                  <div className="mt-1 text-xs font-semibold text-teal-800">
                    {analytics.competencySummary.latestAptitude}
                  </div>
                </div>
              ) : (
                <div className="mt-4 rounded-xl border border-dashed border-teal-200 bg-white/80 p-3.5 text-xs text-slate-500">
                  Aún no has realizado ningún simulacro competencial.
                </div>
              )}
            </div>

            <Link
              href="/competencial"
              className="mt-5 flex w-full items-center justify-center gap-2 rounded-xl bg-teal-700 py-2.5 text-sm font-semibold text-white transition hover:bg-teal-800"
            >
              Ir al módulo competencial <ArrowRight className="h-4 w-4" />
            </Link>
          </section>
        </div>

        {/* Recent Completed Exams */}
        {recentCompleted.length > 0 && (
          <section className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs">
            <div className="mb-3 flex items-center justify-between">
              <h2 className="text-base font-bold text-slate-900">Últimos simulacros corregidos</h2>
              <Link href="/historial" className="text-xs font-semibold text-teal-700 hover:underline">
                Ver historial completo →
              </Link>
            </div>
            <div className="divide-y divide-slate-100">
              {recentCompleted.map((s) => (
                <Link
                  key={s.id}
                  href={`/examen/${s.id}`}
                  className="flex flex-wrap items-center justify-between gap-3 py-3 transition hover:bg-slate-50/70"
                >
                  <div className="flex items-center gap-3">
                    <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-teal-50 text-teal-700">
                      {s.scoreOver10 >= 5 ? <CheckCircle2 className="h-5 w-5" /> : <Award className="h-5 w-5 text-amber-600" />}
                    </span>
                    <div>
                      <div className="text-sm font-bold text-slate-900">{s.title}</div>
                      <div className="text-xs text-slate-500">
                        {formatShortDate(s.completedAt ?? s.startedAt)} · {s.correctCount}✓ · {s.wrongCount}✗ ·{' '}
                        {s.unansweredCount} blancas
                      </div>
                    </div>
                  </div>
                  <div className="font-mono text-lg font-extrabold text-slate-900">
                    {s.scoreOver10.toFixed(2)} <span className="text-xs font-medium text-slate-400">/10</span>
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

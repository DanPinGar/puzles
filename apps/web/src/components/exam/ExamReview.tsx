'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  AlertTriangle,
  ArrowLeft,
  Bookmark,
  Check,
  ChevronDown,
  ChevronUp,
  Circle,
  Heart,
  RotateCcw,
  X,
} from 'lucide-react';
import {
  CATEGORIES,
  SUBCATEGORIES,
  getPenaltyLabel,
  type ExamAnswerInput,
  type ExamScoreSummary,
  type PenaltyMode,
  type Question,
} from '@psico/engine';
import { OptionVisual, QuestionVisual } from '@/components/visuals/QuestionVisual';
import { cn, formatDurationMMSS } from '@/lib/utils';

interface ExamReviewProps {
  sessionId: string;
  title: string;
  penaltyMode: PenaltyMode;
  questions: Question[];
  answers: ExamAnswerInput[];
  summary: ExamScoreSummary;
  initialFavoriteIds: string[];
}

type FilterMode = 'all' | 'wrong' | 'unanswered' | 'correct' | 'favorites';

export function ExamReview({
  sessionId,
  title,
  penaltyMode,
  questions,
  answers,
  summary,
  initialFavoriteIds,
}: ExamReviewProps) {
  const router = useRouter();
  const [filter, setFilter] = useState<FilterMode>('all');
  const [favorites, setFavorites] = useState<Set<string>>(() => new Set(initialFavoriteIds));
  const [openOthers, setOpenOthers] = useState<Set<string>>(new Set());
  const [openExplanations, setOpenExplanations] = useState<Set<string>>(() => {
    // Open explanations automatically for wrong and unanswered items (high study value!)
    const answerMap = new Map(answers.map((a) => [a.questionId, a.selectedOptionId]));
    const set = new Set<string>();
    for (const q of questions) {
      if (answerMap.get(q.id) !== q.correctOptionId) {
        set.add(q.id);
      }
    }
    return set;
  });
  const [retryingMistakes, setRetryingMistakes] = useState(false);
  const [reportedIds, setReportedIds] = useState<Set<string>>(new Set());

  const answerMap = useMemo(() => new Map(answers.map((a) => [a.questionId, a.selectedOptionId])), [answers]);

  const items = useMemo(
    () =>
      questions.map((question, idx) => {
        const selectedId = answerMap.get(question.id) ?? null;
        const status: 'correct' | 'wrong' | 'unanswered' = !selectedId
          ? 'unanswered'
          : selectedId === question.correctOptionId
            ? 'correct'
            : 'wrong';
        return { index: idx + 1, question, selectedId, status };
      }),
    [answerMap, questions],
  );

  const filteredItems = useMemo(() => {
    return items.filter((it) => {
      if (filter === 'all') return true;
      if (filter === 'favorites') return favorites.has(it.question.id);
      return it.status === filter;
    });
  }, [favorites, filter, items]);

  async function handleToggleFavorite(questionId: string) {
    setFavorites((prev) => {
      const next = new Set(prev);
      if (next.has(questionId)) next.delete(questionId);
      else next.add(questionId);
      return next;
    });
    await fetch('/api/questions/favorite', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ questionId, sessionId }),
    }).catch(() => undefined);
  }

  async function handleQuickReport(questionId: string) {
    if (reportedIds.has(questionId)) return;
    setReportedIds((prev) => new Set(prev).add(questionId));
    await fetch('/api/questions/report', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        questionId,
        sessionId,
        reason: 'enunciado_confuso',
        comment: 'Reportado desde pantalla de revisión',
      }),
    }).catch(() => undefined);
  }

  async function handlePracticeMistakes() {
    setRetryingMistakes(true);
    try {
      const res = await fetch('/api/exams', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          mode: 'mistakes_review',
          title: 'Repaso de fallos pendientes',
          questionCount: Math.max(5, Math.min(30, summary.wrong + 5)),
          durationSeconds: Math.max(300, Math.min(30, summary.wrong + 5) * 45),
          penaltyMode: 'none',
        }),
      });
      const data = (await res.json()) as { session?: { id: string } };
      if (res.ok && data.session?.id) {
        router.push(`/examen/${data.session.id}`);
      }
    } finally {
      setRetryingMistakes(false);
    }
  }

  function toggleSet(setter: React.Dispatch<React.SetStateAction<Set<string>>>, id: string) {
    setter((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  const scoreTone =
    summary.scoreOver10 >= 7
      ? 'from-emerald-600 to-teal-700'
      : summary.scoreOver10 >= 5
        ? 'from-blue-700 to-indigo-800'
        : 'from-rose-600 to-orange-700';

  return (
    <div className="min-h-screen bg-[#f4f7f6] pb-16">
      {/* Top Bar */}
      <header className="sticky top-0 z-20 border-b border-slate-200 bg-white/95 backdrop-blur">
        <div className="mx-auto flex max-w-4xl items-center justify-between px-4 py-3 sm:px-6">
          <Link
            href="/"
            className="flex items-center gap-2 text-sm font-semibold text-slate-700 hover:text-teal-700"
          >
            <ArrowLeft className="h-4 w-4" />
            Volver al inicio
          </Link>
          <span className="truncate text-xs font-semibold text-slate-500 sm:text-sm">{title}</span>
          <Link
            href="/simulacros"
            className="rounded-lg bg-teal-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-teal-800"
          >
            Nuevo test
          </Link>
        </div>
      </header>

      <div className="mx-auto max-w-4xl px-4 py-6 sm:px-6">
        {/* Hero Score Card */}
        <section className={cn('rounded-3xl bg-gradient-to-br p-6 text-white shadow-md sm:p-8', scoreTone)}>
          <div className="flex flex-col justify-between gap-6 sm:flex-row sm:items-center">
            <div>
              <span className="inline-block rounded-full bg-white/20 px-3 py-1 text-xs font-semibold backdrop-blur">
                {getPenaltyLabel(penaltyMode)}
              </span>
              <h1 className="mt-2 text-2xl font-extrabold tracking-tight sm:text-3xl">{title}</h1>
              <p className="mt-1 text-sm text-white/85">
                Tiempo empleado: <strong>{formatDurationMMSS(summary.totalTimeSeconds)}</strong> ({summary.avgSecondsPerQuestion}{' '}
                s/pregunta) · Precisión sobre respondidas: <strong>{summary.accuracyPct}%</strong>
              </p>
            </div>

            <div className="flex items-baseline gap-2 rounded-2xl bg-white/15 px-6 py-4 backdrop-blur">
              <span className="font-mono text-4xl font-extrabold sm:text-5xl">
                {summary.scoreOver10.toFixed(2)}
              </span>
              <span className="text-lg font-semibold text-white/80">/ 10</span>
            </div>
          </div>

          <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
            <div className="rounded-2xl bg-white/15 p-3 backdrop-blur">
              <div className="text-xs text-white/80">Aciertos</div>
              <div className="mt-0.5 font-mono text-xl font-bold">{summary.correct}</div>
            </div>
            <div className="rounded-2xl bg-white/15 p-3 backdrop-blur">
              <div className="text-xs text-white/80">Fallos</div>
              <div className="mt-0.5 font-mono text-xl font-bold">{summary.wrong}</div>
            </div>
            <div className="rounded-2xl bg-white/15 p-3 backdrop-blur">
              <div className="text-xs text-white/80">Sin contestar</div>
              <div className="mt-0.5 font-mono text-xl font-bold">{summary.unanswered}</div>
            </div>
            <div className="rounded-2xl bg-white/15 p-3 backdrop-blur">
              <div className="text-xs text-white/80">Puntos netos</div>
              <div className="mt-0.5 font-mono text-xl font-bold">
                {summary.netPoints} / {summary.total}
              </div>
            </div>
          </div>

          {summary.wrong > 0 && (
            <div className="mt-5 flex flex-wrap gap-3">
              <button
                type="button"
                onClick={handlePracticeMistakes}
                disabled={retryingMistakes}
                className="inline-flex items-center gap-2 rounded-xl bg-white px-4 py-2.5 text-sm font-bold text-slate-900 shadow-xs transition hover:bg-slate-100"
              >
                <RotateCcw className="h-4 w-4" />
                {retryingMistakes ? 'Generando...' : 'Repasar mis fallos ahora'}
              </button>
            </div>
          )}
        </section>

        {/* Category Breakdown */}
        {summary.byCategory.length > 1 && (
          <section className="mt-5 rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs">
            <h2 className="mb-3 text-sm font-bold uppercase tracking-wider text-slate-500">
              Desglose por bloque
            </h2>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {summary.byCategory.map((cat) => {
                const meta = CATEGORIES[cat.category];
                return (
                  <div key={cat.category} className="rounded-xl border border-slate-100 bg-slate-50/70 p-3">
                    <div className="flex items-center justify-between text-xs font-bold text-slate-800">
                      <span>{meta.shortLabel}</span>
                      <span>{cat.accuracyPct}%</span>
                    </div>
                    <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-slate-200">
                      <div
                        className="h-full rounded-full"
                        style={{ width: `${cat.accuracyPct}%`, backgroundColor: meta.color }}
                      />
                    </div>
                    <div className="mt-1.5 flex gap-3 text-[11px] text-slate-500">
                      <span className="text-emerald-700 font-semibold">{cat.correct} bien</span>
                      <span className="text-rose-700 font-semibold">{cat.wrong} mal</span>
                      <span>{cat.unanswered} blancas</span>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        )}

        {/* Filter Pills */}
        <div className="mt-6 flex flex-wrap items-center gap-2">
          {(
            [
              { id: 'all', label: `Todas (${items.length})` },
              { id: 'wrong', label: `Fallos (${summary.wrong})` },
              { id: 'unanswered', label: `Sin contestar (${summary.unanswered})` },
              { id: 'correct', label: `Aciertos (${summary.correct})` },
              { id: 'favorites', label: `Favoritas (${items.filter((i) => favorites.has(i.question.id)).length})` },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFilter(tab.id)}
              className={cn(
                'rounded-full px-3.5 py-1.5 text-xs font-semibold transition',
                filter === tab.id
                  ? 'bg-slate-900 text-white shadow-xs'
                  : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-100',
              )}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Scrollable Question Review Cards (matching reference app review screen!) */}
        <div className="mt-4 space-y-4">
          {filteredItems.map(({ index, question, selectedId, status }) => {
            const catMeta = CATEGORIES[question.category];
            const subMeta = SUBCATEGORIES[question.subcategory];
            const correctOpt = question.options.find((o) => o.id === question.correctOptionId)!;
            const userOpt = selectedId ? question.options.find((o) => o.id === selectedId) : null;
            const otherOpts = question.options.filter(
              (o) => o.id !== question.correctOptionId && o.id !== selectedId,
            );

            const badgeBg =
              status === 'correct'
                ? 'bg-emerald-600'
                : status === 'wrong'
                  ? 'bg-rose-600'
                  : 'bg-amber-500';

            const showOthers = openOthers.has(question.id);
            const showExp = openExplanations.has(question.id);
            const isFav = favorites.has(question.id);

            return (
              <article
                key={question.id}
                className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-xs"
              >
                {/* Header + Prompt */}
                <div className="flex items-start gap-3.5">
                  <span
                    className={cn(
                      'flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-sm font-bold text-white',
                      badgeBg,
                    )}
                  >
                    {index}
                  </span>

                  <div className="min-w-0 flex-1">
                    {question.passage && (
                      <details className="mb-3 rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs text-slate-600">
                        <summary className="cursor-pointer font-semibold text-slate-700">
                          Ver texto: {question.passageTitle ?? 'Lectura'}
                        </summary>
                        <p className="mt-2 whitespace-pre-line leading-relaxed">{question.passage}</p>
                      </details>
                    )}

                    <p className="text-base font-semibold text-slate-900">{question.prompt}</p>

                    {question.stimulusText && (
                      <div className="mt-2.5 overflow-x-auto rounded-lg bg-slate-100 px-3 py-2 font-mono text-sm font-bold text-slate-800 break-all">
                        {question.stimulusText}
                      </div>
                    )}

                    {question.visual && (
                      <div className="mt-3 flex justify-center">
                        <QuestionVisual visual={question.visual} />
                      </div>
                    )}

                    {/* Outcome Lines (✗ User Wrong / ○ Sin contestar / ✓ Correct) */}
                    <div className="mt-4 space-y-2">
                      {status === 'wrong' && userOpt && (
                        <div className="flex items-center gap-2.5 text-sm font-semibold text-rose-700">
                          <X className="h-4 w-4 shrink-0" />
                          {userOpt.visual ? (
                            <div className="rounded-lg border border-rose-200 bg-rose-50/60 p-1.5">
                              <OptionVisual visual={userOpt.visual} />
                            </div>
                          ) : (
                            <span>{userOpt.text}</span>
                          )}
                        </div>
                      )}

                      {status === 'unanswered' && (
                        <div className="flex items-center gap-2.5 text-sm font-semibold text-amber-600">
                          <Circle className="h-4 w-4 shrink-0" />
                          <span>Sin contestar</span>
                        </div>
                      )}

                      <div className="flex items-center gap-2.5 text-sm font-semibold text-emerald-700">
                        <Check className="h-4 w-4 shrink-0" />
                        {correctOpt.visual ? (
                          <div className="rounded-lg border border-emerald-200 bg-emerald-50/70 p-1.5">
                            <OptionVisual visual={correctOpt.visual} />
                          </div>
                        ) : (
                          <span>{correctOpt.text}</span>
                        )}
                      </div>
                    </div>

                    {/* Collapsible Otras respuestas */}
                    <div className="mt-3 border-t border-slate-100 pt-2.5">
                      <button
                        type="button"
                        onClick={() => toggleSet(setOpenOthers, question.id)}
                        className="flex w-full items-center justify-between py-1 text-sm font-medium text-slate-600 hover:text-slate-900"
                      >
                        <span>Otras respuestas</span>
                        {showOthers ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
                      </button>

                      {showOthers && (
                        <div className="mt-2 flex flex-wrap gap-2">
                          {otherOpts.map((o) => (
                            <div
                              key={o.id}
                              className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs text-slate-600"
                            >
                              {o.visual ? <OptionVisual visual={o.visual} /> : o.text}
                            </div>
                          ))}
                        </div>
                      )}
                    </div>

                    {/* Bookmark Category / Subcategory + Favorite + Warning Report */}
                    <div className="mt-3 flex items-center justify-between border-t border-slate-100 pt-3">
                      <div className="flex items-center gap-2.5">
                        <Bookmark className="h-4 w-4 text-slate-500" />
                        <div className="leading-tight">
                          <div className="text-xs font-bold text-slate-900">{catMeta.shortLabel}</div>
                          <div className="text-xs text-slate-500">{subMeta.label}</div>
                        </div>
                      </div>

                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => void handleToggleFavorite(question.id)}
                          className={cn(
                            'rounded-full p-2 transition',
                            isFav
                              ? 'bg-rose-50 text-rose-600'
                              : 'text-slate-400 hover:bg-slate-100 hover:text-slate-700',
                          )}
                          title="Favorita"
                        >
                          <Heart className={cn('h-4 w-4', isFav && 'fill-current')} />
                        </button>
                        <button
                          type="button"
                          onClick={() => void handleQuickReport(question.id)}
                          className={cn(
                            'flex h-8 w-8 items-center justify-center rounded-full transition',
                            reportedIds.has(question.id)
                              ? 'bg-emerald-100 text-emerald-700'
                              : 'bg-amber-500 text-white hover:bg-amber-600',
                          )}
                          title={reportedIds.has(question.id) ? 'Pregunta reportada' : 'Reportar pregunta'}
                        >
                          <AlertTriangle className="h-4 w-4" />
                        </button>
                      </div>
                    </div>

                    {/* Collapsible Explicación */}
                    <div className="mt-2.5 border-t border-slate-100 pt-2">
                      <button
                        type="button"
                        onClick={() => toggleSet(setOpenExplanations, question.id)}
                        className="flex w-full items-center justify-between py-1 text-sm font-semibold text-slate-700 hover:text-teal-700"
                      >
                        <span>Explicación</span>
                        {showExp ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
                      </button>

                      {showExp && (
                        <div className="mt-2 rounded-xl border border-teal-100 bg-teal-50/60 p-3.5 text-sm leading-relaxed text-slate-800">
                          {question.explanation}
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </article>
            );
          })}

          {filteredItems.length === 0 && (
            <div className="rounded-2xl border border-dashed border-slate-200 bg-white p-10 text-center text-sm text-slate-500">
              No hay preguntas en este filtro.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

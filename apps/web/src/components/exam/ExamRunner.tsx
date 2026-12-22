'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  AlertCircle,
  ArrowLeft,
  ChevronLeft,
  ChevronRight,
  Clock,
  Heart,
  ListOrdered,
  Type,
  X,
} from 'lucide-react';
import {
  getPenaltyLabel,
  type ExamAnswerInput,
  type PenaltyMode,
  type PublicQuestion,
} from '@psico/engine';
import { OptionVisual, QuestionVisual } from '@/components/visuals/QuestionVisual';
import { cn, formatDurationMMSS } from '@/lib/utils';

interface ExamRunnerProps {
  sessionId: string;
  title: string;
  penaltyMode: PenaltyMode;
  durationSeconds: number;
  initialElapsedSeconds: number;
  questions: PublicQuestion[];
  initialAnswers: ExamAnswerInput[];
  initialFavoriteIds: string[];
  initialFontSize: 'sm' | 'md' | 'lg';
}

const REPORT_REASONS = [
  { id: 'respuesta_incorrecta', label: 'Posible error en las opciones o solución' },
  { id: 'enunciado_confuso', label: 'Enunciado ambiguo o poco claro' },
  { id: 'error_ortografico', label: 'Error ortográfico o tipográfico' },
  { id: 'grafico_defectuoso', label: 'Problema de visualización del gráfico SVG' },
  { id: 'otro', label: 'Otro motivo' },
] as const;

export function ExamRunner({
  sessionId,
  title,
  penaltyMode,
  durationSeconds,
  initialElapsedSeconds,
  questions,
  initialAnswers,
  initialFavoriteIds,
  initialFontSize,
}: ExamRunnerProps) {
  const router = useRouter();
  const draftKey = `psico_exam_draft_${sessionId}`;

  const [currentIndex, setCurrentIndex] = useState(0);
  const [fontSize, setFontSize] = useState<'sm' | 'md' | 'lg'>(initialFontSize);
  const [elapsedSeconds, setElapsedSeconds] = useState(initialElapsedSeconds);
  const [answersMap, setAnswersMap] = useState<Record<string, 'a' | 'b' | 'c' | 'd' | null>>(() => {
    const base: Record<string, 'a' | 'b' | 'c' | 'd' | null> = {};
    for (const a of initialAnswers) {
      base[a.questionId] = a.selectedOptionId;
    }
    return base;
  });
  const [timePerQMap, setTimePerQMap] = useState<Record<string, number>>(() => {
    const base: Record<string, number> = {};
    for (const a of initialAnswers) {
      if (a.timeSpentSeconds) base[a.questionId] = a.timeSpentSeconds;
    }
    return base;
  });

  const [favorites, setFavorites] = useState<Set<string>>(() => new Set(initialFavoriteIds));
  const [showNavigator, setShowNavigator] = useState(false);
  const [showFinishModal, setShowFinishModal] = useState(false);
  const [showReportModal, setShowReportModal] = useState(false);
  const [reportReason, setReportReason] = useState<(typeof REPORT_REASONS)[number]['id']>('enunciado_confuso');
  const [reportComment, setReportComment] = useState('');
  const [reportFeedback, setReportFeedback] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const submittedRef = useRef(false);
  const currentQuestion = questions[currentIndex]!;

  // Recover localStorage draft if newer than server state (protects mobile reload/connection drop)
  useEffect(() => {
    try {
      const raw = localStorage.getItem(draftKey);
      if (!raw) return;
      const parsed = JSON.parse(raw) as {
        answersMap?: Record<string, 'a' | 'b' | 'c' | 'd' | null>;
        elapsedSeconds?: number;
        currentIndex?: number;
      };
      if (parsed.elapsedSeconds && parsed.elapsedSeconds > initialElapsedSeconds && parsed.answersMap) {
        setAnswersMap((prev) => ({ ...prev, ...parsed.answersMap }));
        setElapsedSeconds(Math.min(durationSeconds, parsed.elapsedSeconds));
        if (typeof parsed.currentIndex === 'number' && parsed.currentIndex < questions.length) {
          setCurrentIndex(parsed.currentIndex);
        }
      }
    } catch {
      // Ignore storage errors
    }
  }, [draftKey, durationSeconds, initialElapsedSeconds, questions.length]);

  const buildAnswersPayload = useCallback((): ExamAnswerInput[] => {
    return questions.map((q) => ({
      questionId: q.id,
      selectedOptionId: answersMap[q.id] ?? null,
      timeSpentSeconds: timePerQMap[q.id] ?? 0,
    }));
  }, [answersMap, questions, timePerQMap]);

  // Save draft to localStorage immediately on answer/index changes
  useEffect(() => {
    try {
      localStorage.setItem(
        draftKey,
        JSON.stringify({ answersMap, elapsedSeconds, currentIndex }),
      );
    } catch {
      // Ignore quota errors
    }
  }, [answersMap, currentIndex, draftKey, elapsedSeconds]);

  const handleSubmitExam = useCallback(async () => {
    if (submittedRef.current) return;
    submittedRef.current = true;
    setSubmitting(true);
    setSubmitError(null);

    try {
      const res = await fetch(`/api/exams/${sessionId}/submit`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          answers: buildAnswersPayload(),
          elapsedSeconds: Math.min(durationSeconds, elapsedSeconds),
        }),
      });
      if (!res.ok) {
        const data = (await res.json().catch(() => ({}))) as { error?: string };
        throw new Error(data.error ?? 'Error al corregir el examen');
      }
      try {
        localStorage.removeItem(draftKey);
      } catch {
        // Ignore
      }
      router.refresh();
    } catch (err) {
      submittedRef.current = false;
      setSubmitting(false);
      setSubmitError(err instanceof Error ? err.message : 'No se pudo enviar el examen');
    }
  }, [buildAnswersPayload, draftKey, durationSeconds, elapsedSeconds, router, sessionId]);

  // 1-second timer tick + per-question elapsed counter
  useEffect(() => {
    const timer = setInterval(() => {
      setElapsedSeconds((prev) => {
        const next = prev + 1;
        if (next >= durationSeconds) {
          clearInterval(timer);
          void handleSubmitExam();
          return durationSeconds;
        }
        return next;
      });
      setTimePerQMap((prev) => ({
        ...prev,
        [currentQuestion.id]: (prev[currentQuestion.id] ?? 0) + 1,
      }));
    }, 1000);
    return () => clearInterval(timer);
  }, [currentQuestion.id, durationSeconds, handleSubmitExam]);

  // Periodic server autosave every 15 seconds
  useEffect(() => {
    const interval = setInterval(() => {
      if (submittedRef.current) return;
      void fetch(`/api/exams/${sessionId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          answers: buildAnswersPayload(),
          elapsedSeconds,
        }),
      });
    }, 15000);
    return () => clearInterval(interval);
  }, [buildAnswersPayload, elapsedSeconds, sessionId]);

  const selectOption = useCallback(
    (optId: 'a' | 'b' | 'c' | 'd') => {
      setAnswersMap((prev) => ({
        ...prev,
        // Allow toggling off to leave blank (essential when penalty mode is active!)
        [currentQuestion.id]: prev[currentQuestion.id] === optId ? null : optId,
      }));
    },
    [currentQuestion.id],
  );

  const toggleFavorite = useCallback(async () => {
    const qId = currentQuestion.id;
    setFavorites((prev) => {
      const next = new Set(prev);
      if (next.has(qId)) next.delete(qId);
      else next.add(qId);
      return next;
    });
    await fetch('/api/questions/favorite', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ questionId: qId, sessionId }),
    }).catch(() => undefined);
  }, [currentQuestion.id, sessionId]);

  // Desktop keyboard shortcuts (1-4 / A-D, arrows, F)
  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if (showReportModal || showFinishModal) return;
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;

      if (e.key === 'ArrowRight') {
        setCurrentIndex((i) => Math.min(questions.length - 1, i + 1));
      } else if (e.key === 'ArrowLeft') {
        setCurrentIndex((i) => Math.max(0, i - 1));
      } else if (e.key === '1' || e.key.toLowerCase() === 'a') {
        selectOption('a');
      } else if (e.key === '2' || e.key.toLowerCase() === 'b') {
        selectOption('b');
      } else if (e.key === '3' || e.key.toLowerCase() === 'c') {
        selectOption('c');
      } else if (e.key === '4' || e.key.toLowerCase() === 'd') {
        selectOption('d');
      } else if (e.key.toLowerCase() === 'f') {
        void toggleFavorite();
      }
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [questions.length, selectOption, showFinishModal, showReportModal, toggleFavorite]);

  function cycleFontSize() {
    const next = fontSize === 'sm' ? 'md' : fontSize === 'md' ? 'lg' : 'sm';
    setFontSize(next);
    void fetch('/api/auth/me', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ preferredFontSize: next }),
    });
  }

  async function handleExitPause() {
    await fetch(`/api/exams/${sessionId}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        answers: buildAnswersPayload(),
        elapsedSeconds,
      }),
    }).catch(() => undefined);
    router.push('/');
  }

  async function handleSendReport(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch('/api/questions/report', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        questionId: currentQuestion.id,
        sessionId,
        reason: reportReason,
        comment: reportComment.trim() || undefined,
      }),
    });
    if (res.ok) {
      setReportFeedback('Reporte registrado. Gracias por ayudar a pulir el banco.');
      setReportComment('');
      setTimeout(() => {
        setShowReportModal(false);
        setReportFeedback(null);
      }, 1200);
    }
  }

  const remainingSeconds = Math.max(0, durationSeconds - elapsedSeconds);
  const timeProgressPct = durationSeconds > 0 ? Math.max(0, (remainingSeconds / durationSeconds) * 100) : 0;
  const isLowTime = remainingSeconds <= 120;

  const answeredCount = useMemo(
    () => questions.filter((q) => Boolean(answersMap[q.id])).length,
    [answersMap, questions],
  );
  const selectedId = answersMap[currentQuestion.id] ?? null;
  const isFav = favorites.has(currentQuestion.id);

  const fontClasses = {
    sm: { prompt: 'text-base', passage: 'text-sm leading-relaxed', option: 'text-sm' },
    md: { prompt: 'text-lg', passage: 'text-[15px] leading-relaxed', option: 'text-base' },
    lg: { prompt: 'text-xl', passage: 'text-lg leading-relaxed', option: 'text-lg' },
  }[fontSize];

  return (
    <div className="flex min-h-screen flex-col bg-slate-50">
      {/* Sticky Top Chrome (matching reference app ergonomics) */}
      <header className="sticky top-0 z-30 bg-white shadow-xs">
        <div className="mx-auto flex max-w-3xl items-center justify-between px-3 py-3 sm:px-5">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={handleExitPause}
              className="rounded-lg p-1.5 text-slate-600 hover:bg-slate-100 hover:text-slate-900"
              title="Pausar y guardar progreso"
              aria-label="Pausar y volver"
            >
              <ArrowLeft className="h-5 w-5" />
            </button>

            <div
              className={cn(
                'flex items-center gap-1.5 rounded-full px-3 py-1 font-mono text-sm font-bold',
                isLowTime ? 'animate-pulse bg-rose-100 text-rose-700' : 'bg-slate-100 text-slate-800',
              )}
            >
              <Clock className="h-4 w-4" />
              <span>{formatDurationMMSS(remainingSeconds)}</span>
            </div>

            <span className="hidden max-w-[220px] truncate text-xs font-medium text-slate-500 sm:inline">
              {title}
            </span>
          </div>

          <div className="flex items-center gap-1 sm:gap-2">
            <button
              type="button"
              onClick={() => setShowReportModal(true)}
              className="rounded-lg p-2 text-slate-600 hover:bg-amber-50 hover:text-amber-700"
              title="Reportar incidencia en esta pregunta"
              aria-label="Reportar pregunta"
            >
              <AlertCircle className="h-5 w-5" />
            </button>

            <button
              type="button"
              onClick={cycleFontSize}
              className="flex items-center gap-0.5 rounded-lg px-2 py-1.5 text-slate-700 hover:bg-slate-100"
              title={`Tamaño de texto (${fontSize.toUpperCase()})`}
              aria-label="Cambiar tamaño de fuente"
            >
              <Type className="h-5 w-5" />
              <span className="text-[10px] font-bold uppercase text-slate-500">{fontSize}</span>
            </button>

            <button
              type="button"
              onClick={() => setShowNavigator(true)}
              className="flex items-center gap-1 rounded-lg bg-slate-100 px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-200"
              title="Navegador de preguntas"
              aria-label="Abrir índice de preguntas"
            >
              <ListOrdered className="h-4 w-4" />
              <span>
                {answeredCount}/{questions.length}
              </span>
            </button>
          </div>
        </div>

        {/* Thin Blue Countdown Progress Bar */}
        <div className="h-1 w-full bg-slate-200">
          <div
            className={cn(
              'h-full transition-all duration-1000',
              isLowTime ? 'bg-rose-600' : 'bg-blue-800',
            )}
            style={{ width: `${timeProgressPct}%` }}
          />
        </div>
      </header>

      {/* Question Canvas */}
      <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col px-4 py-5 pb-28 sm:px-6 sm:py-7">
        {/* Question Header Row */}
        <div className="mb-4 flex items-center justify-between">
          <div>
            <h1 className="text-base font-bold text-slate-900 sm:text-lg">
              Pregunta {currentIndex + 1} de {questions.length}
            </h1>
            <p className="text-xs text-slate-500">{getPenaltyLabel(penaltyMode)}</p>
          </div>

          <button
            type="button"
            onClick={toggleFavorite}
            className={cn(
              'rounded-full p-2 transition-colors',
              isFav ? 'bg-rose-50 text-rose-600' : 'text-slate-400 hover:bg-slate-100 hover:text-slate-700',
            )}
            title={isFav ? 'Quitar de favoritas' : 'Guardar en favoritas (tecla F)'}
            aria-label="Marcar como favorita"
          >
            <Heart className={cn('h-5 w-5', isFav && 'fill-current')} />
          </button>
        </div>

        {/* Long Reading Comprehension Passage */}
        {currentQuestion.passage && (
          <article className="mb-5 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs sm:p-6">
            {currentQuestion.passageTitle && (
              <h2 className="mb-2 text-sm font-bold uppercase tracking-wide text-teal-800">
                {currentQuestion.passageTitle}
              </h2>
            )}
            <p className={cn('whitespace-pre-line text-slate-700', fontClasses.passage)}>
              {currentQuestion.passage}
            </p>
          </article>
        )}

        {/* Prompt & Stimulus */}
        <div className="mb-5 rounded-2xl border border-slate-200/80 bg-white p-4 shadow-xs sm:p-6">
          <p className={cn('font-semibold text-slate-900', fontClasses.prompt)}>{currentQuestion.prompt}</p>

          {currentQuestion.stimulusText && (
            <div className="mt-4 overflow-x-auto rounded-xl border border-slate-200 bg-slate-50 px-4 py-3.5 text-center font-mono text-base font-bold tracking-wide text-slate-900 break-all sm:text-lg">
              {currentQuestion.stimulusText}
            </div>
          )}

          {currentQuestion.visual && (
            <div className="mt-3 flex justify-center">
              <QuestionVisual visual={currentQuestion.visual} />
            </div>
          )}
        </div>

        {/* 4 Single-Select Option Cards (Green Highlight on Selected, faithful to reference app) */}
        <div className="space-y-3" role="radiogroup" aria-label="Opciones de respuesta">
          {currentQuestion.options.map((opt, idx) => {
            const isSelected = selectedId === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                role="radio"
                aria-checked={isSelected}
                onClick={() => selectOption(opt.id)}
                className={cn(
                  'group flex w-full items-center gap-4 rounded-2xl border-2 px-4 py-3.5 text-left transition-all active:scale-[0.995]',
                  isSelected
                    ? 'border-emerald-600 bg-emerald-100/80 text-emerald-950 shadow-xs'
                    : 'border-slate-200 bg-white text-slate-800 hover:border-slate-300 hover:bg-slate-50/70',
                )}
              >
                <span
                  className={cn(
                    'flex h-6 w-6 shrink-0 items-center justify-center rounded-full border-2 transition-colors',
                    isSelected ? 'border-emerald-700 bg-emerald-700' : 'border-slate-400 bg-white',
                  )}
                >
                  {isSelected && <span className="h-2.5 w-2.5 rounded-full bg-white" />}
                </span>

                <div className="flex flex-1 items-center justify-center sm:justify-start">
                  {opt.visual ? (
                    <div className="flex w-full justify-center py-1">
                      <OptionVisual visual={opt.visual} />
                    </div>
                  ) : (
                    <span className={cn('font-medium', fontClasses.option)}>{opt.text}</span>
                  )}
                </div>

                <span className="hidden rounded-md bg-slate-100 px-1.5 py-0.5 font-mono text-[11px] font-semibold text-slate-400 sm:inline">
                  {idx + 1}
                </span>
              </button>
            );
          })}
        </div>

        <p className="mt-4 hidden text-center text-xs text-slate-400 sm:block">
          Atajos teclado: <kbd className="rounded bg-slate-200 px-1.5 py-0.5 font-mono text-slate-600">1–4</kbd> responder
          · <kbd className="rounded bg-slate-200 px-1.5 py-0.5 font-mono text-slate-600">←</kbd>{' '}
          <kbd className="rounded bg-slate-200 px-1.5 py-0.5 font-mono text-slate-600">→</kbd> navegar · pulsa la misma
          opción para dejarla en blanco
        </p>
      </main>

      {/* Fixed Bottom Controls (<  Terminar examen  >) */}
      <footer className="pb-safe fixed inset-x-0 bottom-0 z-30 border-t border-slate-200 bg-white/95 backdrop-blur">
        <div className="mx-auto flex max-w-3xl items-center justify-between px-4 py-3 sm:px-6">
          <button
            type="button"
            disabled={currentIndex === 0}
            onClick={() => setCurrentIndex((i) => Math.max(0, i - 1))}
            className="flex h-11 w-11 items-center justify-center rounded-full bg-blue-900 text-white shadow-xs transition hover:bg-blue-800 disabled:bg-slate-200 disabled:text-slate-400"
            aria-label="Pregunta anterior"
          >
            <ChevronLeft className="h-6 w-6" />
          </button>

          <button
            type="button"
            onClick={() => setShowFinishModal(true)}
            disabled={submitting}
            className="rounded-xl border border-slate-300 bg-white px-5 py-2.5 text-sm font-semibold text-slate-800 shadow-xs transition hover:bg-slate-100 active:scale-[0.99]"
          >
            {submitting ? 'Corrigiendo...' : 'Terminar examen'}
          </button>

          <button
            type="button"
            disabled={currentIndex === questions.length - 1}
            onClick={() => setCurrentIndex((i) => Math.min(questions.length - 1, i + 1))}
            className="flex h-11 w-11 items-center justify-center rounded-full bg-blue-900 text-white shadow-xs transition hover:bg-blue-800 disabled:bg-slate-200 disabled:text-slate-400"
            aria-label="Pregunta siguiente"
          >
            <ChevronRight className="h-6 w-6" />
          </button>
        </div>
      </footer>

      {/* Question Navigator Drawer */}
      {showNavigator && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-slate-900/50 p-0 sm:items-center sm:p-4">
          <div className="w-full max-w-lg rounded-t-3xl bg-white p-5 shadow-xl sm:rounded-2xl">
            <div className="mb-4 flex items-center justify-between">
              <div>
                <h2 className="text-base font-bold text-slate-900">Mapa de preguntas</h2>
                <p className="text-xs text-slate-500">
                  {answeredCount} contestadas · {questions.length - answeredCount} sin contestar
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowNavigator(false)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="grid max-h-72 grid-cols-6 gap-2 overflow-y-auto py-1 sm:grid-cols-8">
              {questions.map((q, idx) => {
                const isAns = Boolean(answersMap[q.id]);
                const isCurr = idx === currentIndex;
                const qFav = favorites.has(q.id);
                return (
                  <button
                    key={q.id}
                    type="button"
                    onClick={() => {
                      setCurrentIndex(idx);
                      setShowNavigator(false);
                    }}
                    className={cn(
                      'relative flex h-10 items-center justify-center rounded-xl text-sm font-bold transition',
                      isCurr
                        ? 'bg-blue-900 text-white ring-2 ring-blue-300'
                        : isAns
                          ? 'bg-emerald-100 text-emerald-900 hover:bg-emerald-200'
                          : 'bg-slate-100 text-slate-600 hover:bg-slate-200',
                    )}
                  >
                    {idx + 1}
                    {qFav && <span className="absolute right-1 top-1 h-1.5 w-1.5 rounded-full bg-rose-500" />}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Finish Exam Confirmation Modal */}
      {showFinishModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl">
            <h2 className="text-lg font-bold text-slate-900">¿Terminar y corregir el examen?</h2>
            <p className="mt-2 text-sm text-slate-600">
              Has respondido <strong className="text-slate-900">{answeredCount}</strong> de{' '}
              <strong className="text-slate-900">{questions.length}</strong> preguntas.
              {questions.length - answeredCount > 0 && (
                <> Quedan <strong className="text-amber-700">{questions.length - answeredCount}</strong> sin contestar.</>
              )}
            </p>
            {submitError && (
              <div className="mt-3 rounded-xl bg-rose-50 p-3 text-xs font-medium text-rose-700">{submitError}</div>
            )}
            <div className="mt-6 flex items-center justify-end gap-3">
              <button
                type="button"
                onClick={() => setShowFinishModal(false)}
                disabled={submitting}
                className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
              >
                Seguir revisando
              </button>
              <button
                type="button"
                onClick={() => void handleSubmitExam()}
                disabled={submitting}
                className="rounded-xl bg-teal-700 px-5 py-2 text-sm font-semibold text-white hover:bg-teal-800 disabled:opacity-60"
              >
                {submitting ? 'Corrigiendo...' : 'Sí, corregir ahora'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Report Question Modal */}
      {showReportModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <form onSubmit={handleSendReport} className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-bold text-slate-900">Reportar pregunta #{currentIndex + 1}</h2>
              <button
                type="button"
                onClick={() => setShowReportModal(false)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="mt-4 space-y-2">
              {REPORT_REASONS.map((r) => (
                <label
                  key={r.id}
                  className={cn(
                    'flex cursor-pointer items-center gap-2.5 rounded-xl border p-2.5 text-sm',
                    reportReason === r.id ? 'border-amber-500 bg-amber-50/70 font-medium' : 'border-slate-200',
                  )}
                >
                  <input
                    type="radio"
                    name="reason"
                    checked={reportReason === r.id}
                    onChange={() => setReportReason(r.id)}
                  />
                  <span>{r.label}</span>
                </label>
              ))}
            </div>

            <textarea
              value={reportComment}
              onChange={(e) => setReportComment(e.target.value)}
              rows={3}
              placeholder="Comentario opcional para el revisor..."
              className="mt-3 w-full rounded-xl border border-slate-200 p-3 text-sm"
            />

            {reportFeedback && (
              <p className="mt-2 rounded-lg bg-emerald-50 p-2 text-xs font-semibold text-emerald-700">{reportFeedback}</p>
            )}

            <div className="mt-4 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowReportModal(false)}
                className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-medium text-slate-600"
              >
                Cancelar
              </button>
              <button
                type="submit"
                className="rounded-xl bg-amber-600 px-4 py-2 text-sm font-semibold text-white hover:bg-amber-700"
              >
                Enviar reporte
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}

'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { ArrowLeft, ChevronLeft, ChevronRight, Clock, ListOrdered, X } from 'lucide-react';
import type { CompetencyTriadAnswer } from '@psico/engine';
import { cn, formatDurationMMSS } from '@/lib/utils';

interface PublicTriad {
  id: string;
  blockNumber: number;
  contextTag: string;
  statements: Array<{ id: 'A' | 'B' | 'C'; text: string }>;
}

interface CompetencyRunnerProps {
  sessionId: string;
  title: string;
  durationSeconds: number;
  initialElapsedSeconds: number;
  triads: PublicTriad[];
  initialAnswers: CompetencyTriadAnswer[];
}

export function CompetencyRunner({
  sessionId,
  title,
  durationSeconds,
  initialElapsedSeconds,
  triads,
  initialAnswers,
}: CompetencyRunnerProps) {
  const router = useRouter();
  const [index, setIndex] = useState(0);
  const [elapsedSeconds, setElapsedSeconds] = useState(initialElapsedSeconds);
  const [answersMap, setAnswersMap] = useState<
    Record<string, { mostId?: 'A' | 'B' | 'C'; leastId?: 'A' | 'B' | 'C' }>
  >(() => {
    const map: Record<string, { mostId?: 'A' | 'B' | 'C'; leastId?: 'A' | 'B' | 'C' }> = {};
    for (const a of initialAnswers) {
      map[a.triadId] = { mostId: a.mostId, leastId: a.leastId };
    }
    return map;
  });
  const [showNav, setShowNav] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const submittedRef = useRef(false);

  const current = triads[index]!;
  const currentChoice = answersMap[current.id] ?? {};

  const buildCompleteAnswers = useCallback((): CompetencyTriadAnswer[] => {
    const list: CompetencyTriadAnswer[] = [];
    for (const t of triads) {
      const ch = answersMap[t.id];
      if (ch?.mostId && ch?.leastId && ch.mostId !== ch.leastId) {
        list.push({ triadId: t.id, mostId: ch.mostId, leastId: ch.leastId });
      }
    }
    return list;
  }, [answersMap, triads]);

  const handleSubmit = useCallback(async () => {
    if (submittedRef.current) return;
    submittedRef.current = true;
    setSubmitting(true);
    try {
      const res = await fetch(`/api/competencial/${sessionId}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          answers: buildCompleteAnswers(),
          elapsedSeconds: Math.min(durationSeconds, elapsedSeconds),
        }),
      });
      if (res.ok) {
        router.refresh();
      } else {
        submittedRef.current = false;
        setSubmitting(false);
      }
    } catch {
      submittedRef.current = false;
      setSubmitting(false);
    }
  }, [buildCompleteAnswers, durationSeconds, elapsedSeconds, router, sessionId]);

  useEffect(() => {
    const timer = setInterval(() => {
      setElapsedSeconds((prev) => {
        if (prev + 1 >= durationSeconds) {
          clearInterval(timer);
          void handleSubmit();
          return durationSeconds;
        }
        return prev + 1;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [durationSeconds, handleSubmit]);

  useEffect(() => {
    const saveInt = setInterval(() => {
      if (submittedRef.current) return;
      void fetch(`/api/competencial/${sessionId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ answers: buildCompleteAnswers(), elapsedSeconds }),
      });
    }, 15000);
    return () => clearInterval(saveInt);
  }, [buildCompleteAnswers, elapsedSeconds, sessionId]);

  function pickMost(stmtId: 'A' | 'B' | 'C') {
    setAnswersMap((prev) => {
      const cur = prev[current.id] ?? {};
      return {
        ...prev,
        [current.id]: {
          mostId: cur.mostId === stmtId ? undefined : stmtId,
          leastId: cur.leastId === stmtId ? undefined : cur.leastId,
        },
      };
    });
  }

  function pickLeast(stmtId: 'A' | 'B' | 'C') {
    setAnswersMap((prev) => {
      const cur = prev[current.id] ?? {};
      return {
        ...prev,
        [current.id]: {
          mostId: cur.mostId === stmtId ? undefined : cur.mostId,
          leastId: cur.leastId === stmtId ? undefined : stmtId,
        },
      };
    });
  }

  const completedCount = buildCompleteAnswers().length;
  const remaining = Math.max(0, durationSeconds - elapsedSeconds);
  const progressPct = Math.round((completedCount / triads.length) * 100);

  return (
    <div className="flex min-h-screen flex-col bg-slate-50">
      <header className="sticky top-0 z-30 bg-white shadow-xs">
        <div className="mx-auto flex max-w-3xl items-center justify-between px-4 py-3">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={async () => {
                await fetch(`/api/competencial/${sessionId}`, {
                  method: 'PATCH',
                  headers: { 'Content-Type': 'application/json' },
                  body: JSON.stringify({ answers: buildCompleteAnswers(), elapsedSeconds }),
                }).catch(() => undefined);
                router.push('/competencial');
              }}
              className="rounded-lg p-1.5 text-slate-600 hover:bg-slate-100"
            >
              <ArrowLeft className="h-5 w-5" />
            </button>
            <div className="flex items-center gap-1.5 rounded-full bg-slate-100 px-3 py-1 font-mono text-sm font-bold text-slate-800">
              <Clock className="h-4 w-4" />
              {formatDurationMMSS(remaining)}
            </div>
            <span className="hidden truncate text-xs font-medium text-slate-500 sm:inline">{title}</span>
          </div>

          <button
            type="button"
            onClick={() => setShowNav(true)}
            className="flex items-center gap-1.5 rounded-lg bg-slate-100 px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-200"
          >
            <ListOrdered className="h-4 w-4" />
            {completedCount}/{triads.length}
          </button>
        </div>
        <div className="h-1 w-full bg-slate-200">
          <div className="h-full bg-teal-700 transition-all" style={{ width: `${progressPct}%` }} />
        </div>
      </header>

      <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col px-4 py-6 pb-28 sm:px-6">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <div>
            <span className="rounded-full bg-teal-50 px-2.5 py-0.5 text-xs font-bold text-teal-800">
              {current.contextTag}
            </span>
            <h1 className="mt-1.5 text-lg font-bold text-slate-900">
              Bloque {index + 1} de {triads.length}
            </h1>
          </div>
          <p className="text-xs text-slate-500">
            Marca la afirmación que <strong className="text-emerald-700">MEJOR (M)</strong> y la que{' '}
            <strong className="text-rose-700">PEOR (P)</strong> te representa.
          </p>
        </div>

        <div className="space-y-3">
          {current.statements.map((stmt) => {
            const isMost = currentChoice.mostId === stmt.id;
            const isLeast = currentChoice.leastId === stmt.id;
            return (
              <div
                key={stmt.id}
                className={cn(
                  'rounded-2xl border-2 bg-white p-4 transition sm:p-5',
                  isMost
                    ? 'border-emerald-500 bg-emerald-50/40'
                    : isLeast
                      ? 'border-rose-400 bg-rose-50/40'
                      : 'border-slate-200',
                )}
              >
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                  <div className="flex items-start gap-3">
                    <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-slate-100 text-xs font-bold text-slate-700">
                      {stmt.id}
                    </span>
                    <p className="text-sm font-medium leading-relaxed text-slate-800 sm:text-base">{stmt.text}</p>
                  </div>

                  <div className="flex shrink-0 items-center justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => pickMost(stmt.id)}
                      className={cn(
                        'rounded-xl border-2 px-3.5 py-2 text-xs font-bold transition',
                        isMost
                          ? 'border-emerald-600 bg-emerald-600 text-white shadow-xs'
                          : 'border-slate-200 bg-white text-slate-600 hover:border-emerald-400 hover:text-emerald-700',
                      )}
                    >
                      M · Mejor
                    </button>
                    <button
                      type="button"
                      onClick={() => pickLeast(stmt.id)}
                      className={cn(
                        'rounded-xl border-2 px-3.5 py-2 text-xs font-bold transition',
                        isLeast
                          ? 'border-rose-600 bg-rose-600 text-white shadow-xs'
                          : 'border-slate-200 bg-white text-slate-600 hover:border-rose-400 hover:text-rose-700',
                      )}
                    >
                      P · Peor
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </main>

      <footer className="pb-safe fixed inset-x-0 bottom-0 z-30 border-t border-slate-200 bg-white/95 backdrop-blur">
        <div className="mx-auto flex max-w-3xl items-center justify-between px-4 py-3">
          <button
            type="button"
            disabled={index === 0}
            onClick={() => setIndex((i) => Math.max(0, i - 1))}
            className="flex h-11 w-11 items-center justify-center rounded-full bg-blue-900 text-white disabled:bg-slate-200 disabled:text-slate-400"
          >
            <ChevronLeft className="h-6 w-6" />
          </button>

          <button
            type="button"
            onClick={() => setShowConfirm(true)}
            disabled={submitting}
            className="rounded-xl border border-slate-300 bg-white px-5 py-2.5 text-sm font-semibold text-slate-800 hover:bg-slate-100"
          >
            {submitting ? 'Evaluando perfil...' : 'Finalizar prueba'}
          </button>

          <button
            type="button"
            disabled={index === triads.length - 1}
            onClick={() => setIndex((i) => Math.min(triads.length - 1, i + 1))}
            className="flex h-11 w-11 items-center justify-center rounded-full bg-blue-900 text-white disabled:bg-slate-200 disabled:text-slate-400"
          >
            <ChevronRight className="h-6 w-6" />
          </button>
        </div>
      </footer>

      {showNav && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-slate-900/50 sm:items-center sm:p-4">
          <div className="w-full max-w-lg rounded-t-3xl bg-white p-5 shadow-xl sm:rounded-2xl">
            <div className="mb-3 flex items-center justify-between">
              <h2 className="text-base font-bold text-slate-900">Bloques ({completedCount}/{triads.length})</h2>
              <button type="button" onClick={() => setShowNav(false)} className="rounded-lg p-1 text-slate-400">
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="grid max-h-72 grid-cols-6 gap-2 overflow-y-auto sm:grid-cols-10">
              {triads.map((t, i) => {
                const ch = answersMap[t.id];
                const done = Boolean(ch?.mostId && ch?.leastId && ch.mostId !== ch.leastId);
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => {
                      setIndex(i);
                      setShowNav(false);
                    }}
                    className={cn(
                      'h-9 rounded-lg text-xs font-bold',
                      i === index
                        ? 'bg-blue-900 text-white'
                        : done
                          ? 'bg-emerald-100 text-emerald-900'
                          : 'bg-slate-100 text-slate-600',
                    )}
                  >
                    {i + 1}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {showConfirm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl">
            <h2 className="text-lg font-bold text-slate-900">¿Evaluar prueba competencial?</h2>
            <p className="mt-2 text-sm text-slate-600">
              Has completado <strong>{completedCount}</strong> de <strong>{triads.length}</strong> bloques (con Mejor y
              Peor marcados).
            </p>
            <div className="mt-6 flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setShowConfirm(false)}
                className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-700"
              >
                Seguir respondiendo
              </button>
              <button
                type="button"
                onClick={() => void handleSubmit()}
                disabled={submitting}
                className="rounded-xl bg-teal-700 px-5 py-2 text-sm font-semibold text-white hover:bg-teal-800"
              >
                Ver informe competencial
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

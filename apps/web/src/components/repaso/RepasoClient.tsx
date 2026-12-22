'use client';

import React, { useState } from 'react';
import { Check, CheckCircle2, Heart, RotateCcw } from 'lucide-react';
import { CATEGORIES, SUBCATEGORIES } from '@psico/engine';
import type { UserQuestionStatRecord } from '@/lib/repository/types';
import { OptionVisual, QuestionVisual } from '@/components/visuals/QuestionVisual';
import { QuickStartButton } from '@/components/exam/QuickStartButton';
import { cn } from '@/lib/utils';

interface RepasoClientProps {
  initialMistakes: UserQuestionStatRecord[];
  initialFavorites: UserQuestionStatRecord[];
}

export function RepasoClient({ initialMistakes, initialFavorites }: RepasoClientProps) {
  const [tab, setTab] = useState<'mistakes' | 'favorites'>('mistakes');
  const [mistakes, setMistakes] = useState(initialMistakes);
  const [favorites, setFavorites] = useState(initialFavorites);

  async function markMastered(questionId: string) {
    setMistakes((prev) => prev.filter((m) => m.questionId !== questionId));
    await fetch('/api/questions/stats', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ questionId }),
    }).catch(() => undefined);
  }

  async function removeFavorite(questionId: string) {
    setFavorites((prev) => prev.filter((f) => f.questionId !== questionId));
    await fetch('/api/questions/favorite', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ questionId }),
    }).catch(() => undefined);
  }

  const activeList = tab === 'mistakes' ? mistakes : favorites;

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs sm:flex-row sm:items-center">
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => setTab('mistakes')}
            className={cn(
              'inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-bold transition',
              tab === 'mistakes' ? 'bg-rose-600 text-white shadow-xs' : 'bg-slate-100 text-slate-600 hover:bg-slate-200',
            )}
          >
            <RotateCcw className="h-4 w-4" />
            Fallos pendientes ({mistakes.length})
          </button>
          <button
            type="button"
            onClick={() => setTab('favorites')}
            className={cn(
              'inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-bold transition',
              tab === 'favorites' ? 'bg-teal-700 text-white shadow-xs' : 'bg-slate-100 text-slate-600 hover:bg-slate-200',
            )}
          >
            <Heart className="h-4 w-4" />
            Favoritas ({favorites.length})
          </button>
        </div>

        {tab === 'mistakes' ? (
          <QuickStartButton
            mode="mistakes_review"
            title="Test de repaso de fallos"
            questionCount={Math.max(1, Math.min(30, mistakes.length))}
            durationSeconds={Math.max(120, Math.min(30, mistakes.length) * 45)}
            penaltyMode="none"
            label={`Lanzar test de fallos (${Math.min(30, mistakes.length)})`}
            disabled={mistakes.length === 0}
            className="bg-rose-600 hover:bg-rose-700"
          />
        ) : (
          <QuickStartButton
            mode="favorites_review"
            title="Test de preguntas favoritas"
            questionCount={Math.max(1, Math.min(30, favorites.length))}
            durationSeconds={Math.max(120, Math.min(30, favorites.length) * 45)}
            penaltyMode="none"
            label={`Practicar favoritas (${Math.min(30, favorites.length)})`}
            disabled={favorites.length === 0}
          />
        )}
      </div>

      {activeList.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-200 bg-white p-12 text-center">
          <CheckCircle2 className="mx-auto h-10 w-10 text-emerald-500" />
          <h2 className="mt-3 text-base font-bold text-slate-900">
            {tab === 'mistakes' ? '¡Sin fallos pendientes!' : 'No tienes preguntas favoritas guardadas'}
          </h2>
          <p className="mt-1 text-sm text-slate-500">
            {tab === 'mistakes'
              ? 'Cada pregunta que falles en un simulacro aparecerá aquí automáticamente hasta que la aciertes o la marques como dominada.'
              : 'Pulsa el corazón ♡ en cualquier pregunta durante un examen o revisión para tenerla siempre a mano.'}
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {activeList.map((stat) => {
            const q = stat.questionSnapshot;
            const correctOpt = q.options.find((o) => o.id === q.correctOptionId);
            return (
              <article key={stat.questionId} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2 text-xs font-semibold">
                    <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-slate-700">
                      {CATEGORIES[stat.category].shortLabel}
                    </span>
                    <span className="text-slate-500">{SUBCATEGORIES[stat.subcategory].label}</span>
                    {stat.timesWrong > 0 && (
                      <span className="rounded-full bg-rose-50 px-2 py-0.5 text-rose-700">
                        Fallada {stat.timesWrong}×
                      </span>
                    )}
                  </div>

                  {tab === 'mistakes' ? (
                    <button
                      type="button"
                      onClick={() => void markMastered(stat.questionId)}
                      className="inline-flex items-center gap-1 rounded-lg border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-800 hover:bg-emerald-100"
                    >
                      <Check className="h-3.5 w-3.5" />
                      Marcar dominada
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => void removeFavorite(stat.questionId)}
                      className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-semibold text-slate-600 hover:bg-slate-100"
                    >
                      Quitar ♡
                    </button>
                  )}
                </div>

                <p className="mt-3 text-sm font-bold text-slate-900 sm:text-base">{q.prompt}</p>
                {q.stimulusText && (
                  <div className="mt-2 rounded-lg bg-slate-100 px-3 py-2 font-mono text-sm font-bold text-slate-800 break-all">
                    {q.stimulusText}
                  </div>
                )}
                {q.visual && (
                  <div className="mt-3 flex justify-center">
                    <QuestionVisual visual={q.visual} />
                  </div>
                )}

                {correctOpt && (
                  <div className="mt-3 flex items-center gap-2 text-sm font-semibold text-emerald-700">
                    <Check className="h-4 w-4 shrink-0" />
                    {correctOpt.visual ? <OptionVisual visual={correctOpt.visual} /> : <span>{correctOpt.text}</span>}
                  </div>
                )}

                <div className="mt-3 rounded-xl bg-teal-50/70 p-3 text-xs leading-relaxed text-slate-700">
                  <strong className="text-teal-900">Explicación:</strong> {q.explanation}
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}

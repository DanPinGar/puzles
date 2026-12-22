'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Award, Clock, Flame, Loader2, SlidersHorizontal, Sparkles, Zap } from 'lucide-react';
import {
  CATEGORY_LIST,
  EXAM_PRESETS,
  type CategoryId,
  type Difficulty,
  type PenaltyMode,
} from '@psico/engine';
import { cn } from '@/lib/utils';

const PRESET_CARDS = [
  {
    key: 'classic_30',
    badge: 'Estilo App',
    desc: 'Formato idéntico al de la app de referencia: 30 preguntas variadas en 20 minutos, sin penalización.',
    icon: Sparkles,
    accent: 'border-blue-200 hover:border-blue-400',
  },
  {
    key: 'tragsa_official',
    badge: 'Perfil Tragsa',
    desc: 'Alta exigencia temporal (40 preguntas en 25 min) con penalización −0,33 por error.',
    icon: Award,
    accent: 'border-teal-200 hover:border-teal-500 ring-1 ring-teal-100',
  },
  {
    key: 'tragsa_no_penalty',
    badge: 'Tragsa Libre',
    desc: '40 preguntas en 25 minutos para entrenar velocidad de lectura sin resta por error.',
    icon: Clock,
    accent: 'border-emerald-200 hover:border-emerald-400',
  },
  {
    key: 'express_15',
    badge: 'Express',
    desc: 'Sesión rápida de 15 preguntas en 10 minutos para practicar desde el móvil en cualquier hueco.',
    icon: Zap,
    accent: 'border-amber-200 hover:border-amber-400',
  },
  {
    key: 'marathon_60',
    badge: 'Resistencia',
    desc: '60 preguntas en 40 minutos (−0,33) para entrenar la fatiga mental y concentración sostenida.',
    icon: Flame,
    accent: 'border-rose-200 hover:border-rose-400',
  },
] as const;

export function ExamLauncher() {
  const router = useRouter();
  const [loadingKey, setLoadingKey] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Custom exam configurator state
  const [questionCount, setQuestionCount] = useState(30);
  const [durationMinutes, setDurationMinutes] = useState(20);
  const [penaltyMode, setPenaltyMode] = useState<PenaltyMode>('third');
  const [difficulty, setDifficulty] = useState<Difficulty | 'mixed'>('mixed');
  const [selectedCategories, setSelectedCategories] = useState<CategoryId[]>(
    CATEGORY_LIST.map((c) => c.id),
  );

  function toggleCategory(cat: CategoryId) {
    setSelectedCategories((prev) =>
      prev.includes(cat) ? (prev.length > 1 ? prev.filter((c) => c !== cat) : prev) : [...prev, cat],
    );
  }

  async function launchPreset(key: string) {
    const preset = EXAM_PRESETS[key];
    if (!preset) return;
    setLoadingKey(key);
    setError(null);
    try {
      const res = await fetch('/api/exams', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(preset),
      });
      const data = (await res.json()) as { session?: { id: string }; error?: string };
      if (!res.ok || !data.session?.id) throw new Error(data.error ?? 'Error al generar el examen');
      router.push(`/examen/${data.session.id}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error inesperado');
      setLoadingKey(null);
    }
  }

  async function launchCustom(e: React.FormEvent) {
    e.preventDefault();
    setLoadingKey('custom');
    setError(null);
    try {
      const res = await fetch('/api/exams', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          mode: 'custom',
          title: `Simulacro a medida (${questionCount} preg.)`,
          questionCount,
          durationSeconds: durationMinutes * 60,
          penaltyMode,
          difficulty,
          categories: selectedCategories,
        }),
      });
      const data = (await res.json()) as { session?: { id: string }; error?: string };
      if (!res.ok || !data.session?.id) throw new Error(data.error ?? 'Error al crear simulacro');
      router.push(`/examen/${data.session.id}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error inesperado');
      setLoadingKey(null);
    }
  }

  return (
    <div className="space-y-8">
      {error && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-700">
          {error}
        </div>
      )}

      {/* Presets Grid */}
      <section>
        <h2 className="mb-3 text-sm font-bold uppercase tracking-wider text-slate-500">
          Simulacros preconfigurados
        </h2>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {PRESET_CARDS.map((card) => {
            const preset = EXAM_PRESETS[card.key]!;
            const Icon = card.icon;
            const busy = loadingKey === card.key;
            return (
              <div
                key={card.key}
                className={cn(
                  'flex flex-col justify-between rounded-2xl border bg-white p-5 shadow-xs transition',
                  card.accent,
                )}
              >
                <div>
                  <div className="flex items-center justify-between">
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-2.5 py-1 text-xs font-bold text-slate-700">
                      <Icon className="h-3.5 w-3.5 text-teal-700" />
                      {card.badge}
                    </span>
                    <span className="font-mono text-xs font-semibold text-slate-500">
                      {preset.questionCount} preg · {Math.round(preset.durationSeconds / 60)} min
                    </span>
                  </div>
                  <h3 className="mt-3 text-base font-bold text-slate-900">{preset.title}</h3>
                  <p className="mt-1.5 text-xs leading-relaxed text-slate-600">{card.desc}</p>
                </div>

                <button
                  type="button"
                  onClick={() => void launchPreset(card.key)}
                  disabled={loadingKey !== null}
                  className="mt-5 flex w-full items-center justify-center gap-2 rounded-xl bg-slate-900 py-2.5 text-sm font-semibold text-white transition hover:bg-teal-700 disabled:opacity-50"
                >
                  {busy && <Loader2 className="h-4 w-4 animate-spin" />}
                  {busy ? 'Generando preguntas...' : 'Comenzar simulacro'}
                </button>
              </div>
            );
          })}
        </div>
      </section>

      {/* Custom Builder */}
      <section className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-xs sm:p-6">
        <div className="mb-5 flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-teal-50 text-teal-700">
            <SlidersHorizontal className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-base font-bold text-slate-900">Configurador a medida</h2>
            <p className="text-xs text-slate-500">
              Combina bloques, ajusta la penalización de Tragsa, el tiempo y el nivel de dificultad.
            </p>
          </div>
        </div>

        <form onSubmit={launchCustom} className="space-y-5">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <label className="block">
              <span className="text-xs font-bold text-slate-700">Nº de preguntas ({questionCount})</span>
              <input
                type="range"
                min={5}
                max={80}
                step={5}
                value={questionCount}
                onChange={(e) => setQuestionCount(Number(e.target.value))}
                className="mt-2 w-full accent-teal-700"
              />
            </label>

            <label className="block">
              <span className="text-xs font-bold text-slate-700">Tiempo límite ({durationMinutes} min)</span>
              <input
                type="range"
                min={5}
                max={60}
                step={5}
                value={durationMinutes}
                onChange={(e) => setDurationMinutes(Number(e.target.value))}
                className="mt-2 w-full accent-teal-700"
              />
            </label>

            <label className="block">
              <span className="text-xs font-bold text-slate-700">Penalización por fallo</span>
              <select
                value={penaltyMode}
                onChange={(e) => setPenaltyMode(e.target.value as PenaltyMode)}
                className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm font-medium"
              >
                <option value="none">Sin penalización (0)</option>
                <option value="quarter">−0,25 por error (4:1)</option>
                <option value="third">−0,33 por error (3:1)</option>
                <option value="half">−0,50 por error (2:1)</option>
              </select>
            </label>

            <label className="block">
              <span className="text-xs font-bold text-slate-700">Dificultad</span>
              <select
                value={String(difficulty)}
                onChange={(e) => {
                  const v = e.target.value;
                  setDifficulty(v === 'mixed' ? 'mixed' : (Number(v) as Difficulty));
                }}
                className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm font-medium"
              >
                <option value="mixed">Mixta (como examen oficial)</option>
                <option value="1">Nivel 1 — Base</option>
                <option value="2">Nivel 2 — Medio</option>
                <option value="3">Nivel 3 — Avanzado</option>
              </select>
            </label>
          </div>

          <div>
            <span className="mb-2 block text-xs font-bold text-slate-700">Bloques incluidos</span>
            <div className="flex flex-wrap gap-2">
              {CATEGORY_LIST.map((cat) => {
                const active = selectedCategories.includes(cat.id);
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => toggleCategory(cat.id)}
                    className={cn(
                      'rounded-xl border px-3.5 py-2 text-xs font-semibold transition',
                      active
                        ? 'border-teal-600 bg-teal-50 text-teal-900'
                        : 'border-slate-200 bg-white text-slate-500 hover:bg-slate-50',
                    )}
                  >
                    {cat.shortLabel}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={loadingKey !== null}
              className="inline-flex items-center gap-2 rounded-xl bg-teal-700 px-6 py-2.5 text-sm font-semibold text-white shadow-xs transition hover:bg-teal-800 disabled:opacity-50"
            >
              {loadingKey === 'custom' && <Loader2 className="h-4 w-4 animate-spin" />}
              Generar simulacro personalizado
            </button>
          </div>
        </form>
      </section>
    </div>
  );
}

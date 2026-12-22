'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Loader2, Play } from 'lucide-react';
import type { CategoryId, Difficulty, ExamMode, PenaltyMode, SubcategoryId } from '@psico/engine';
import { cn } from '@/lib/utils';

interface QuickStartButtonProps {
  mode: ExamMode;
  title: string;
  questionCount: number;
  durationSeconds: number;
  penaltyMode?: PenaltyMode;
  categories?: CategoryId[];
  subcategories?: SubcategoryId[];
  difficulty?: Difficulty | 'mixed';
  label: string;
  className?: string;
  disabled?: boolean;
}

export function QuickStartButton({
  mode,
  title,
  questionCount,
  durationSeconds,
  penaltyMode = 'none',
  categories,
  subcategories,
  difficulty = 'mixed',
  label,
  className,
  disabled = false,
}: QuickStartButtonProps) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleStart() {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch('/api/exams', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          mode,
          title,
          questionCount,
          durationSeconds,
          penaltyMode,
          categories,
          subcategories,
          difficulty,
        }),
      });
      const data = (await res.json()) as { session?: { id: string }; error?: string };
      if (!res.ok || !data.session?.id) {
        throw new Error(data.error ?? 'No se pudo iniciar el examen');
      }
      router.push(`/examen/${data.session.id}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error inesperado');
      setLoading(false);
    }
  }

  return (
    <div className="inline-flex flex-col">
      <button
        type="button"
        onClick={handleStart}
        disabled={loading || disabled}
        className={cn(
          'inline-flex items-center justify-center gap-2 rounded-xl bg-teal-700 px-4 py-2.5 text-sm font-semibold text-white shadow-xs transition hover:bg-teal-800 disabled:cursor-not-allowed disabled:opacity-50',
          className,
        )}
      >
        {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Play className="h-4 w-4 fill-current" />}
        <span>{loading ? 'Preparando...' : label}</span>
      </button>
      {error && <span className="mt-1.5 text-xs font-medium text-rose-600">{error}</span>}
    </div>
  );
}

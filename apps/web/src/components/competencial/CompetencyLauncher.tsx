'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Compass, Loader2, ShieldAlert } from 'lucide-react';

export function CompetencyLauncher() {
  const router = useRouter();
  const [loading, setLoading] = useState<'official_60' | 'practice_24' | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function start(preset: 'official_60' | 'practice_24') {
    setLoading(preset);
    setError(null);
    try {
      const res = await fetch('/api/competencial', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ preset }),
      });
      const data = (await res.json()) as { session?: { id: string }; error?: string };
      if (!res.ok || !data.session?.id) throw new Error(data.error ?? 'Error al iniciar la prueba');
      router.push(`/competencial/${data.session.id}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error inesperado');
      setLoading(null);
    }
  }

  return (
    <div className="space-y-4">
      {error && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700">{error}</div>
      )}

      <div className="grid gap-4 md:grid-cols-2">
        <div className="flex flex-col justify-between rounded-2xl border border-teal-200 bg-white p-6 shadow-xs ring-1 ring-teal-100">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-teal-50 px-3 py-1 text-xs font-bold text-teal-800">
              <Compass className="h-3.5 w-3.5" />
              Formato Oficial Tragsa
            </span>
            <h2 className="mt-3 text-lg font-bold text-slate-900">Simulacro Competencial Completo (60 tríadas)</h2>
            <p className="mt-1.5 text-sm leading-relaxed text-slate-600">
              Duración de 90 minutos. Evalúa las 6 competencias clave de Tragsa mediante elección forzosa{' '}
              <strong>Mejor [M] / Peor [P]</strong> e incluye 12 pares ocultos de control de consistencia interna.
            </p>
          </div>
          <button
            type="button"
            onClick={() => void start('official_60')}
            disabled={loading !== null}
            className="mt-5 flex w-full items-center justify-center gap-2 rounded-xl bg-teal-700 py-3 text-sm font-semibold text-white transition hover:bg-teal-800 disabled:opacity-50"
          >
            {loading === 'official_60' && <Loader2 className="h-4 w-4 animate-spin" />}
            Comenzar prueba completa (60 bloques · 90 min)
          </button>
        </div>

        <div className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-blue-50 px-3 py-1 text-xs font-bold text-blue-800">
              <ShieldAlert className="h-3.5 w-3.5" />
              Entrenamiento de Consistencia
            </span>
            <h2 className="mt-3 text-lg font-bold text-slate-900">Práctica Rápida con Detector de Contradicciones (24 tríadas)</h2>
            <p className="mt-1.5 text-sm leading-relaxed text-slate-600">
              35 minutos centrados en los 12 pares de consistencia interna para comprobar si mantienes un perfil
              coherente bajo presión sin contradecirte entre bloques equivalentes.
            </p>
          </div>
          <button
            type="button"
            onClick={() => void start('practice_24')}
            disabled={loading !== null}
            className="mt-5 flex w-full items-center justify-center gap-2 rounded-xl bg-slate-900 py-3 text-sm font-semibold text-white transition hover:bg-slate-800 disabled:opacity-50"
          >
            {loading === 'practice_24' && <Loader2 className="h-4 w-4 animate-spin" />}
            Empezar práctica de consistencia (24 bloques · 35 min)
          </button>
        </div>
      </div>
    </div>
  );
}

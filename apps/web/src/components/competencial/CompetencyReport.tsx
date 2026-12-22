'use client';

import React from 'react';
import Link from 'next/link';
import { ArrowLeft, CheckCircle2, ShieldAlert } from 'lucide-react';
import {
  PolarAngleAxis,
  PolarGrid,
  PolarRadiusAxis,
  Radar,
  RadarChart,
  ResponsiveContainer,
  Tooltip,
} from 'recharts';
import type { CompetencyEvaluationResult } from '@psico/engine';
import { cn, formatDurationMMSS } from '@/lib/utils';

interface CompetencyReportProps {
  title: string;
  elapsedSeconds: number;
  result: CompetencyEvaluationResult;
}

export function CompetencyReport({ title, elapsedSeconds, result }: CompetencyReportProps) {
  const isRisk = result.estimatedAptitude.startsWith('RIESGO');

  return (
    <div className="min-h-screen bg-[#f4f7f6] pb-16">
      <header className="sticky top-0 z-20 border-b border-slate-200 bg-white/95 backdrop-blur">
        <div className="mx-auto flex max-w-4xl items-center justify-between px-4 py-3 sm:px-6">
          <Link href="/competencial" className="flex items-center gap-2 text-sm font-semibold text-slate-700 hover:text-teal-700">
            <ArrowLeft className="h-4 w-4" />
            Volver a Competencial
          </Link>
          <span className="text-xs font-semibold text-slate-500">Informe Tragsa</span>
        </div>
      </header>

      <div className="mx-auto max-w-4xl space-y-6 px-4 py-6 sm:px-6">
        <section
          className={cn(
            'rounded-3xl bg-gradient-to-br p-6 text-white shadow-md sm:p-8',
            isRisk ? 'from-rose-600 to-amber-700' : 'from-teal-700 to-blue-900',
          )}
        >
          <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-center">
            <div>
              <div className="inline-flex items-center gap-1.5 rounded-full bg-white/20 px-3 py-1 text-xs font-bold">
                {isRisk ? <ShieldAlert className="h-4 w-4" /> : <CheckCircle2 className="h-4 w-4" />}
                {result.estimatedAptitude}
              </div>
              <h1 className="mt-2 text-2xl font-extrabold">{title}</h1>
              <p className="mt-1 text-sm text-white/85">
                Bloques completados: {result.answeredBlocks}/{result.totalBlocks} · Tiempo:{' '}
                {formatDurationMMSS(elapsedSeconds)}
              </p>
            </div>

            <div className="flex gap-3">
              <div className="rounded-2xl bg-white/15 px-5 py-3 text-center backdrop-blur">
                <div className="text-xs text-white/80">Estimación Tragsa</div>
                <div className="font-mono text-3xl font-extrabold">
                  {result.overallScoreOver20.toFixed(1)}
                  <span className="text-base font-normal text-white/80"> / 20</span>
                </div>
              </div>
              <div className="rounded-2xl bg-white/15 px-5 py-3 text-center backdrop-blur">
                <div className="text-xs text-white/80">Consistencia</div>
                <div className="font-mono text-3xl font-extrabold">{result.consistencyIndex}%</div>
                <div className="text-[11px] font-semibold text-white/90">{result.consistencyLabel}</div>
              </div>
            </div>
          </div>
        </section>

        {/* Radar Chart + Breakdown */}
        <div className="grid gap-6 lg:grid-cols-2">
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
            <h2 className="text-base font-bold text-slate-900">Perfil radar de competencias</h2>
            <p className="text-xs text-slate-500">Escala normalizada 0–100 en las 6 dimensiones corporativas</p>
            <div className="mt-3 h-72 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <RadarChart data={result.scores}>
                  <PolarGrid stroke="#e2e8f0" />
                  <PolarAngleAxis dataKey="shortLabel" tick={{ fontSize: 12, fill: '#334155', fontWeight: 600 }} />
                  <PolarRadiusAxis domain={[0, 100]} tick={{ fontSize: 10, fill: '#94a3b8' }} />
                  <Tooltip formatter={(val: unknown) => [`${val}/100`, 'Nivel']} />
                  <Radar dataKey="normalizedScore" stroke="#0f766e" fill="#0f766e" fillOpacity={0.32} strokeWidth={2.5} />
                </RadarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
            <h2 className="mb-3 text-base font-bold text-slate-900">Detalle por competencia</h2>
            <div className="space-y-3">
              {result.scores.map((s) => (
                <div key={s.competency}>
                  <div className="flex items-center justify-between text-xs font-bold text-slate-800">
                    <span>{s.label}</span>
                    <span className="font-mono">
                      {s.normalizedScore}/100 · <span className="text-teal-700">{s.level}</span>
                    </span>
                  </div>
                  <div className="mt-1 h-2.5 w-full overflow-hidden rounded-full bg-slate-100">
                    <div
                      className={cn(
                        'h-full rounded-full',
                        s.normalizedScore >= 65
                          ? 'bg-teal-600'
                          : s.normalizedScore >= 46
                            ? 'bg-amber-500'
                            : 'bg-rose-500',
                      )}
                      style={{ width: `${s.normalizedScore}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Recommendations */}
        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
          <h2 className="text-base font-bold text-slate-900">Recomendaciones estratégicas para Tragsa</h2>
          <ul className="mt-3 space-y-2.5 text-sm leading-relaxed text-slate-700">
            {result.recommendations.map((rec, idx) => (
              <li key={idx} className="flex items-start gap-2.5 rounded-xl bg-slate-50 p-3">
                <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-teal-700 text-xs font-bold text-white">
                  {idx + 1}
                </span>
                <span>{rec}</span>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </div>
  );
}

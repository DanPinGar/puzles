'use client';

import React from 'react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type { DashboardAnalytics } from '@/lib/services/analytics';

export function DashboardCharts({ analytics }: { analytics: DashboardAnalytics }) {
  const hasTrend = analytics.scoreTrend.length > 0;
  const hasCatData = analytics.categoryPerformance.some((c) => c.total > 0);

  return (
    <div className="grid gap-5 lg:grid-cols-2">
      {/* Score Evolution */}
      <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs">
        <div className="mb-4 flex items-center justify-between">
          <div>
            <h2 className="text-base font-bold text-slate-900">Evolución de notas</h2>
            <p className="text-xs text-slate-500">Últimos simulacros completados (escala 0–10)</p>
          </div>
          {hasTrend && (
            <span className="rounded-full bg-teal-50 px-2.5 py-1 text-xs font-semibold text-teal-700">
              Media: {analytics.avgScoreOver10.toFixed(2)}
            </span>
          )}
        </div>

        {hasTrend ? (
          <div className="h-60 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={analytics.scoreTrend} margin={{ top: 8, right: 12, left: -18, bottom: 0 }}>
                <defs>
                  <linearGradient id="scoreGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#0f766e" stopOpacity={0.28} />
                    <stop offset="95%" stopColor="#0f766e" stopOpacity={0.02} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                <XAxis dataKey="dateLabel" tick={{ fontSize: 12, fill: '#64748b' }} axisLine={false} tickLine={false} />
                <YAxis domain={[0, 10]} tick={{ fontSize: 12, fill: '#64748b' }} axisLine={false} tickLine={false} />
                <Tooltip
                  contentStyle={{
                    borderRadius: 12,
                    border: '1px solid #e2e8f0',
                    boxShadow: '0 6px 18px rgba(15,23,42,0.08)',
                    fontSize: 13,
                  }}
                  formatter={(value: unknown) => [`${value} / 10`, 'Nota']}
                />
                <Area
                  type="monotone"
                  dataKey="scoreOver10"
                  stroke="#0f766e"
                  strokeWidth={2.5}
                  fill="url(#scoreGrad)"
                  dot={{ r: 4, fill: '#0f766e', strokeWidth: 2, stroke: '#ffffff' }}
                  activeDot={{ r: 6 }}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        ) : (
          <div className="flex h-60 flex-col items-center justify-center rounded-xl border border-dashed border-slate-200 bg-slate-50/70 px-6 text-center">
            <p className="text-sm font-medium text-slate-600">Aún no hay simulacros finalizados</p>
            <p className="mt-1 text-xs text-slate-400">
              Completa tu primer simulacro para visualizar tu curva de progreso aquí.
            </p>
          </div>
        )}
      </div>

      {/* Accuracy by Category */}
      <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs">
        <div className="mb-4">
          <h2 className="text-base font-bold text-slate-900">Acierto por bloque psicotécnico</h2>
          <p className="text-xs text-slate-500">Porcentaje histórico de respuestas correctas por categoría</p>
        </div>

        {hasCatData ? (
          <div className="h-60 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={analytics.categoryPerformance}
                layout="vertical"
                margin={{ top: 4, right: 18, left: 10, bottom: 4 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" horizontal={false} />
                <XAxis type="number" domain={[0, 100]} unit="%" tick={{ fontSize: 12, fill: '#64748b' }} axisLine={false} tickLine={false} />
                <YAxis
                  type="category"
                  dataKey="shortLabel"
                  width={118}
                  tick={{ fontSize: 12, fill: '#334155', fontWeight: 500 }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip
                  contentStyle={{
                    borderRadius: 12,
                    border: '1px solid #e2e8f0',
                    boxShadow: '0 6px 18px rgba(15,23,42,0.08)',
                    fontSize: 13,
                  }}
                  formatter={(value: unknown, _name: unknown, props: { payload?: { correct?: number; total?: number } }) => [
                    `${value}% (${props.payload?.correct ?? 0}/${props.payload?.total ?? 0})`,
                    'Precisión',
                  ]}
                />
                <Bar dataKey="accuracyPct" radius={[0, 8, 8, 0]} barSize={22}>
                  {analytics.categoryPerformance.map((entry) => (
                    <Cell key={entry.category} fill={entry.color} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        ) : (
          <div className="flex h-60 flex-col items-center justify-center rounded-xl border border-dashed border-slate-200 bg-slate-50/70 px-6 text-center">
            <p className="text-sm font-medium text-slate-600">Sin estadísticas por bloque todavía</p>
            <p className="mt-1 text-xs text-slate-400">
              A medida que respondas preguntas, detectaremos automáticamente tus puntos fuertes y débiles.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}

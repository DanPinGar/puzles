import React from 'react';
import { Infinity as InfinityIcon, Sparkles } from 'lucide-react';
import {
  CATEGORY_LIST,
  getCuratedBankStats,
  getSubcategoriesByCategory,
} from '@psico/engine';
import { requireUser } from '@/lib/auth/session';
import { getRepository } from '@/lib/repository';
import { AppShell } from '@/components/layout/AppShell';
import { QuickStartButton } from '@/components/exam/QuickStartButton';

export default async function CategoriasPage() {
  const user = await requireUser();
  const repo = getRepository();
  const stats = await repo.listUserQuestionStats(user.id);
  const mistakesCount = stats.filter((s) => s.needsReview).length;
  const bankStats = getCuratedBankStats();

  const accuracyBySub = new Map<string, { correct: number; total: number }>();
  for (const s of stats) {
    const cur = accuracyBySub.get(s.subcategory) ?? { correct: 0, total: 0 };
    cur.correct += s.timesCorrect;
    cur.total += s.timesCorrect + s.timesWrong;
    accuracyBySub.set(s.subcategory, cur);
  }

  return (
    <AppShell user={user} pendingMistakesCount={mistakesCount}>
      <div className="space-y-8">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-slate-900">Tests por Categorías</h1>
          <p className="mt-1 text-sm text-slate-500">
            Entrena cualquier bloque completo o enfócate en una de las 28 subcategorías específicas. Las subcategorías
            con <span className="font-semibold text-teal-700">∞ Infinito</span> generan ejercicios nuevos cada vez.
          </p>
        </div>

        {CATEGORY_LIST.map((cat) => {
          const subs = getSubcategoriesByCategory(cat.id);
          return (
            <section
              key={cat.id}
              className="rounded-3xl border border-slate-200/80 bg-white p-5 shadow-xs sm:p-6"
            >
              <div className="mb-5 flex flex-col justify-between gap-4 border-b border-slate-100 pb-4 sm:flex-row sm:items-center">
                <div className="flex items-start gap-3">
                  <span
                    className="mt-1 h-4 w-4 shrink-0 rounded-full"
                    style={{ backgroundColor: cat.color }}
                  />
                  <div>
                    <h2 className="text-lg font-extrabold text-slate-900">{cat.label}</h2>
                    <p className="text-xs text-slate-500">{cat.description}</p>
                  </div>
                </div>

                <QuickStartButton
                  mode="category_practice"
                  title={`Bloque: ${cat.shortLabel} (25 preg.)`}
                  categories={[cat.id]}
                  questionCount={25}
                  durationSeconds={18 * 60}
                  penaltyMode="none"
                  label="Test del bloque (25)"
                  className="shrink-0 bg-slate-900 hover:bg-teal-700"
                />
              </div>

              <div className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
                {subs.map((sub) => {
                  const userSub = accuracyBySub.get(sub.id);
                  const accPct =
                    userSub && userSub.total > 0 ? Math.round((userSub.correct / userSub.total) * 100) : null;
                  const curatedCount = bankStats.bySubcategory[sub.id] ?? 0;

                  return (
                    <div
                      key={sub.id}
                      className="flex flex-col justify-between rounded-2xl border border-slate-200/80 bg-slate-50/50 p-4 transition hover:border-teal-300 hover:bg-white"
                    >
                      <div>
                        <div className="flex flex-wrap items-center gap-1.5">
                          {sub.mode === 'generated' ? (
                            <span className="inline-flex items-center gap-1 rounded-full bg-teal-50 px-2 py-0.5 text-[11px] font-bold text-teal-800">
                              <InfinityIcon className="h-3 w-3" /> Infinito
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 rounded-full bg-violet-50 px-2 py-0.5 text-[11px] font-bold text-violet-800">
                              {curatedCount} curadas
                            </span>
                          )}
                          {sub.hasVisual && (
                            <span className="inline-flex items-center gap-1 rounded-full bg-blue-50 px-2 py-0.5 text-[11px] font-bold text-blue-800">
                              <Sparkles className="h-3 w-3" /> SVG
                            </span>
                          )}
                          {accPct !== null && (
                            <span className="ml-auto font-mono text-xs font-bold text-slate-600">
                              {accPct}%
                            </span>
                          )}
                        </div>

                        <h3 className="mt-2 text-sm font-bold text-slate-900">{sub.label}</h3>
                        <p className="mt-1 text-xs leading-relaxed text-slate-500">{sub.description}</p>
                      </div>

                      <div className="mt-4 flex items-center gap-2">
                        <QuickStartButton
                          mode="category_practice"
                          title={`${sub.label} (15 preg.)`}
                          subcategories={[sub.id]}
                          questionCount={15}
                          durationSeconds={12 * 60}
                          penaltyMode="none"
                          label="15 preg."
                          className="flex-1 py-2 text-xs"
                        />
                        <QuickStartButton
                          mode="category_practice"
                          title={`${sub.label} (30 preg.)`}
                          subcategories={[sub.id]}
                          questionCount={30}
                          durationSeconds={20 * 60}
                          penaltyMode="none"
                          label="30 preg."
                          className="border border-slate-200 bg-white py-2 text-xs text-slate-700 hover:bg-slate-100"
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          );
        })}
      </div>
    </AppShell>
  );
}

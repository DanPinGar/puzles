import { CATEGORIES, CATEGORY_LIST, SUBCATEGORIES, type CategoryId, type SubcategoryId } from '@psico/engine';
import type {
  CompetencySessionRecord,
  ExamSessionRecord,
  UserQuestionStatRecord,
} from '@/lib/repository';

export interface DashboardAnalytics {
  totalExamsCompleted: number;
  inProgressExamsCount: number;
  totalQuestionsAnswered: number;
  avgScoreOver10: number;
  bestScoreOver10: number;
  globalAccuracyPct: number;
  totalStudyMinutes: number;
  pendingMistakesCount: number;
  favoritesCount: number;
  streakDays: number;
  scoreTrend: Array<{
    id: string;
    dateLabel: string;
    title: string;
    scoreOver10: number;
    accuracyPct: number;
  }>;
  categoryPerformance: Array<{
    category: CategoryId;
    label: string;
    shortLabel: string;
    color: string;
    total: number;
    correct: number;
    wrong: number;
    accuracyPct: number;
  }>;
  weakestSubcategories: Array<{
    subcategory: SubcategoryId;
    label: string;
    categoryLabel: string;
    total: number;
    wrong: number;
    accuracyPct: number;
  }>;
  competencySummary: {
    completedCount: number;
    latestScoreOver20: number | null;
    latestConsistencyIndex: number | null;
    latestAptitude: string | null;
  };
}

function computeStreakDays(completedDates: string[]): number {
  if (completedDates.length === 0) return 0;
  const uniqueDays = new Set(completedDates.map((iso) => iso.slice(0, 10)));
  let streak = 0;
  const cursor = new Date();

  // Check today; if no exam today, check starting from yesterday
  const todayKey = cursor.toISOString().slice(0, 10);
  if (!uniqueDays.has(todayKey)) {
    cursor.setDate(cursor.getDate() - 1);
  }

  while (uniqueDays.has(cursor.toISOString().slice(0, 10))) {
    streak++;
    cursor.setDate(cursor.getDate() - 1);
  }
  return streak;
}

export function buildDashboardAnalytics(
  sessions: ExamSessionRecord[],
  questionStats: UserQuestionStatRecord[],
  competencySessions: CompetencySessionRecord[],
): DashboardAnalytics {
  const completed = sessions.filter((s) => s.status === 'completed');
  const inProgress = sessions.filter((s) => s.status === 'in_progress');

  const totalExamsCompleted = completed.length;
  const totalQuestionsAnswered = completed.reduce((acc, s) => acc + s.correctCount + s.wrongCount, 0);
  const totalCorrect = completed.reduce((acc, s) => acc + s.correctCount, 0);
  const totalStudySeconds =
    completed.reduce((acc, s) => acc + s.elapsedSeconds, 0) +
    competencySessions.filter((c) => c.status === 'completed').reduce((acc, c) => acc + c.elapsedSeconds, 0);

  const avgScoreOver10 =
    totalExamsCompleted > 0
      ? Number((completed.reduce((acc, s) => acc + s.scoreOver10, 0) / totalExamsCompleted).toFixed(2))
      : 0;
  const bestScoreOver10 =
    totalExamsCompleted > 0 ? Math.max(...completed.map((s) => s.scoreOver10)) : 0;
  const globalAccuracyPct =
    totalQuestionsAnswered > 0 ? Math.round((totalCorrect / totalQuestionsAnswered) * 100) : 0;

  const pendingMistakesCount = questionStats.filter((q) => q.needsReview).length;
  const favoritesCount = questionStats.filter((q) => q.isFavorite).length;

  const streakDays = computeStreakDays([
    ...completed.map((s) => s.completedAt ?? s.startedAt),
    ...competencySessions.filter((c) => c.status === 'completed').map((c) => c.completedAt ?? c.startedAt),
  ]);

  // Last 15 completed exams chronological for chart
  const recentChrono = [...completed].slice(0, 15).reverse();
  const scoreTrend = recentChrono.map((s) => {
    const dt = new Date(s.completedAt ?? s.startedAt);
    const dateLabel = `${String(dt.getDate()).padStart(2, '0')}/${String(dt.getMonth() + 1).padStart(2, '0')}`;
    const answered = s.correctCount + s.wrongCount;
    return {
      id: s.id,
      dateLabel,
      title: s.title,
      scoreOver10: Number(s.scoreOver10.toFixed(2)),
      accuracyPct: answered > 0 ? Math.round((s.correctCount / answered) * 100) : 0,
    };
  });

  // Aggregate by category from questionStats (most accurate lifetime view)
  const catMap = new Map<CategoryId, { total: number; correct: number; wrong: number }>();
  const subMap = new Map<SubcategoryId, { total: number; correct: number; wrong: number }>();

  for (const stat of questionStats) {
    const attempts = stat.timesCorrect + stat.timesWrong;
    if (attempts === 0) continue;

    const c = catMap.get(stat.category) ?? { total: 0, correct: 0, wrong: 0 };
    c.total += attempts;
    c.correct += stat.timesCorrect;
    c.wrong += stat.timesWrong;
    catMap.set(stat.category, c);

    const sub = subMap.get(stat.subcategory) ?? { total: 0, correct: 0, wrong: 0 };
    sub.total += attempts;
    sub.correct += stat.timesCorrect;
    sub.wrong += stat.timesWrong;
    subMap.set(stat.subcategory, sub);
  }

  const categoryPerformance = CATEGORY_LIST.map((cat) => {
    const d = catMap.get(cat.id) ?? { total: 0, correct: 0, wrong: 0 };
    return {
      category: cat.id,
      label: cat.label,
      shortLabel: cat.shortLabel,
      color: cat.color,
      total: d.total,
      correct: d.correct,
      wrong: d.wrong,
      accuracyPct: d.total > 0 ? Math.round((d.correct / d.total) * 100) : 0,
    };
  });

  const weakestSubcategories = Array.from(subMap.entries())
    .map(([sub, d]) => ({
      subcategory: sub,
      label: SUBCATEGORIES[sub].label,
      categoryLabel: CATEGORIES[SUBCATEGORIES[sub].category].shortLabel,
      total: d.total,
      wrong: d.wrong,
      accuracyPct: d.total > 0 ? Math.round((d.correct / d.total) * 100) : 0,
    }))
    .filter((item) => item.total >= 1)
    .sort((a, b) => a.accuracyPct - b.accuracyPct || b.wrong - a.wrong)
    .slice(0, 6);

  const completedComp = competencySessions.filter((c) => c.status === 'completed');
  const latestComp = completedComp[0];

  return {
    totalExamsCompleted,
    inProgressExamsCount: inProgress.length,
    totalQuestionsAnswered,
    avgScoreOver10,
    bestScoreOver10,
    globalAccuracyPct,
    totalStudyMinutes: Math.round(totalStudySeconds / 60),
    pendingMistakesCount,
    favoritesCount,
    streakDays,
    scoreTrend,
    categoryPerformance,
    weakestSubcategories,
    competencySummary: {
      completedCount: completedComp.length,
      latestScoreOver20: latestComp ? latestComp.overallScoreOver20 : null,
      latestConsistencyIndex: latestComp ? latestComp.consistencyIndex : null,
      latestAptitude: latestComp?.result?.estimatedAptitude ?? null,
    },
  };
}

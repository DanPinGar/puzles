import { SUBCATEGORIES } from './catalog';
import type {
  CategoryBreakdown,
  CategoryId,
  ExamAnswerInput,
  ExamScoreSummary,
  GradedQuestionResult,
  PenaltyMode,
  PublicQuestion,
  Question,
  SubcategoryBreakdown,
  SubcategoryId,
} from './types';

export function getPenaltyFactor(mode: PenaltyMode): number {
  switch (mode) {
    case 'none':
      return 0;
    case 'quarter':
      return 0.25;
    case 'third':
      return 1 / 3;
    case 'half':
      return 0.5;
  }
}

export function getPenaltyLabel(mode: PenaltyMode): string {
  switch (mode) {
    case 'none':
      return 'Sin penalización';
    case 'quarter':
      return '−0,25 por error (4 errores anulan 1 acierto)';
    case 'third':
      return '−0,33 por error (3 errores anulan 1 acierto)';
    case 'half':
      return '−0,50 por error (2 errores anulan 1 acierto)';
  }
}

export function toPublicQuestion(q: Question): PublicQuestion {
  const { correctOptionId: _c, explanation: _e, ...rest } = q;
  return rest;
}

export function gradeExam(
  questions: Question[],
  answers: ExamAnswerInput[],
  penaltyMode: PenaltyMode,
  totalTimeSeconds: number,
): { results: GradedQuestionResult[]; summary: ExamScoreSummary } {
  const answerMap = new Map<string, ExamAnswerInput>();
  for (const a of answers) {
    answerMap.set(a.questionId, a);
  }

  let correct = 0;
  let wrong = 0;
  let unanswered = 0;

  const catAgg = new Map<CategoryId, { total: number; correct: number; wrong: number; unanswered: number }>();
  const subAgg = new Map<
    SubcategoryId,
    { category: CategoryId; total: number; correct: number; wrong: number; unanswered: number }
  >();

  const results: GradedQuestionResult[] = questions.map((question) => {
    const ans = answerMap.get(question.id);
    const selectedOptionId = ans?.selectedOptionId ?? null;
    const timeSpentSeconds = Math.max(0, Math.round(ans?.timeSpentSeconds ?? 0));

    let status: 'correct' | 'wrong' | 'unanswered';
    if (!selectedOptionId) {
      status = 'unanswered';
      unanswered++;
    } else if (selectedOptionId === question.correctOptionId) {
      status = 'correct';
      correct++;
    } else {
      status = 'wrong';
      wrong++;
    }

    const catEntry = catAgg.get(question.category) ?? { total: 0, correct: 0, wrong: 0, unanswered: 0 };
    catEntry.total++;
    catEntry[status]++;
    catAgg.set(question.category, catEntry);

    const subEntry = subAgg.get(question.subcategory) ?? {
      category: SUBCATEGORIES[question.subcategory].category,
      total: 0,
      correct: 0,
      wrong: 0,
      unanswered: 0,
    };
    subEntry.total++;
    subEntry[status]++;
    subAgg.set(question.subcategory, subEntry);

    return {
      question,
      selectedOptionId,
      status,
      timeSpentSeconds,
    };
  });

  const total = questions.length;
  const penaltyFactor = getPenaltyFactor(penaltyMode);
  const rawNet = correct - wrong * penaltyFactor;
  const netPoints = Math.max(0, Number(rawNet.toFixed(2)));
  const scoreOver10 = total > 0 ? Math.max(0, Number(((rawNet / total) * 10).toFixed(2))) : 0;
  const answeredCount = correct + wrong;
  const accuracyPct = answeredCount > 0 ? Math.round((correct / answeredCount) * 100) : 0;
  const completionPct = total > 0 ? Math.round((answeredCount / total) * 100) : 0;
  const safeTotalTime = Math.max(0, Math.round(totalTimeSeconds));
  const avgSecondsPerQuestion = total > 0 ? Number((safeTotalTime / total).toFixed(1)) : 0;

  const byCategory: CategoryBreakdown[] = Array.from(catAgg.entries()).map(([category, d]) => ({
    category,
    total: d.total,
    correct: d.correct,
    wrong: d.wrong,
    unanswered: d.unanswered,
    accuracyPct: d.total > 0 ? Math.round((d.correct / d.total) * 100) : 0,
  }));

  const bySubcategory: SubcategoryBreakdown[] = Array.from(subAgg.entries()).map(([subcategory, d]) => ({
    subcategory,
    category: d.category,
    total: d.total,
    correct: d.correct,
    wrong: d.wrong,
    unanswered: d.unanswered,
    accuracyPct: d.total > 0 ? Math.round((d.correct / d.total) * 100) : 0,
  }));

  return {
    results,
    summary: {
      total,
      correct,
      wrong,
      unanswered,
      penaltyFactor,
      netPoints,
      scoreOver10,
      accuracyPct,
      completionPct,
      totalTimeSeconds: safeTotalTime,
      avgSecondsPerQuestion,
      byCategory,
      bySubcategory,
    },
  };
}

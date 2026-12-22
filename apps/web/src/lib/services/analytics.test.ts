import { describe, expect, it } from 'vitest';
import { assembleExamQuestions, gradeExam } from '@psico/engine';
import { buildDashboardAnalytics } from './analytics';
import type { ExamSessionRecord, UserQuestionStatRecord } from '@/lib/repository/types';

describe('@psico/web — Dashboard analytics service', () => {
  it('computes KPIs, category accuracy, and weakest subcategories accurately', () => {
    const questions = assembleExamQuestions({
      mode: 'general_classic',
      title: 'Test Analytics',
      questionCount: 20,
      durationSeconds: 1200,
      penaltyMode: 'none',
      seed: 'analytics-test',
    });

    const answers = questions.map((q, idx) => ({
      questionId: q.id,
      selectedOptionId:
        idx < 14 ? q.correctOptionId : q.options.find((o) => o.id !== q.correctOptionId)!.id,
      timeSpentSeconds: 30,
    }));

    const { results, summary } = gradeExam(questions, answers, 'none', 600);
    const now = new Date().toISOString();

    const session: ExamSessionRecord = {
      id: 'sess-1',
      userId: 'u-1',
      mode: 'general_classic',
      title: 'Simulacro 1',
      seed: 'analytics-test',
      penaltyMode: 'none',
      status: 'completed',
      config: {
        mode: 'general_classic',
        title: 'Simulacro 1',
        questionCount: 20,
        durationSeconds: 1200,
        penaltyMode: 'none',
      },
      questions,
      answers,
      summary,
      durationSeconds: 1200,
      elapsedSeconds: 600,
      totalQuestions: 20,
      correctCount: summary.correct,
      wrongCount: summary.wrong,
      unansweredCount: summary.unanswered,
      netPoints: summary.netPoints,
      scoreOver10: summary.scoreOver10,
      startedAt: now,
      completedAt: now,
    };

    const stats: UserQuestionStatRecord[] = results.map((r, idx) => ({
      userId: 'u-1',
      questionId: r.question.id,
      category: r.question.category,
      subcategory: r.question.subcategory,
      questionSnapshot: r.question,
      timesSeen: 1,
      timesCorrect: r.status === 'correct' ? 1 : 0,
      timesWrong: r.status === 'wrong' ? 1 : 0,
      needsReview: r.status === 'wrong',
      isFavorite: idx === 0,
      lastAnsweredAt: now,
    }));

    const analytics = buildDashboardAnalytics([session], stats, []);
    expect(analytics.totalExamsCompleted).toBe(1);
    expect(analytics.avgScoreOver10).toBe(7);
    expect(analytics.globalAccuracyPct).toBe(70);
    expect(analytics.pendingMistakesCount).toBe(6);
    expect(analytics.favoritesCount).toBe(1);
    expect(analytics.streakDays).toBeGreaterThanOrEqual(1);
    expect(analytics.scoreTrend).toHaveLength(1);
    expect(analytics.weakestSubcategories.length).toBeGreaterThan(0);
  });
});

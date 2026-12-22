import { and, desc, eq, sql } from 'drizzle-orm';
import type {
  CategoryId,
  CompetencyEvaluationResult,
  CompetencyTriadAnswer,
  Difficulty,
  ExamAnswerInput,
  ExamConfig,
  ExamScoreSummary,
  PenaltyMode,
  Question,
  QuestionOption,
  SubcategoryId,
} from '@psico/engine';
import { getDb } from '@/db';
import {
  allowedEmails,
  competencySessions,
  curatedQuestions,
  examSessions,
  profiles,
  questionReports,
  userQuestionStats,
} from '@/db/schema';
import { getEnvAdminEmails, getEnvAllowedEmails, isPrivateAccessOnly } from '@/lib/env';
import type {
  AllowedEmailRecord,
  AppRepository,
  CompetencySessionRecord,
  ExamSessionRecord,
  QuestionReportRecord,
  UserProfile,
  UserQuestionStatRecord,
} from './types';

function mapProfile(row: typeof profiles.$inferSelect): UserProfile {
  return {
    id: row.id,
    email: row.email,
    displayName: row.displayName,
    role: row.role,
    preferredFontSize: row.preferredFontSize,
    targetExamDate: row.targetExamDate,
    createdAt: row.createdAt.toISOString(),
  };
}

function mapExamSession(row: typeof examSessions.$inferSelect): ExamSessionRecord {
  return {
    id: row.id,
    userId: row.userId,
    mode: row.mode,
    title: row.title,
    seed: row.seed,
    penaltyMode: row.penaltyMode as PenaltyMode,
    status: row.status,
    config: row.configJson,
    questions: row.questionsJson,
    answers: row.answersJson,
    summary: row.summaryJson ?? null,
    durationSeconds: row.durationSeconds,
    elapsedSeconds: row.elapsedSeconds,
    totalQuestions: row.totalQuestions,
    correctCount: row.correctCount,
    wrongCount: row.wrongCount,
    unansweredCount: row.unansweredCount,
    netPoints: row.netPoints,
    scoreOver10: row.scoreOver10,
    startedAt: row.startedAt.toISOString(),
    completedAt: row.completedAt ? row.completedAt.toISOString() : null,
  };
}

function mapCompetencySession(row: typeof competencySessions.$inferSelect): CompetencySessionRecord {
  return {
    id: row.id,
    userId: row.userId,
    title: row.title,
    blockCount: row.blockCount,
    durationSeconds: row.durationSeconds,
    elapsedSeconds: row.elapsedSeconds,
    status: row.status,
    answers: row.answersJson,
    result: row.resultJson ?? null,
    overallScoreOver20: row.overallScoreOver20,
    consistencyIndex: row.consistencyIndex,
    startedAt: row.startedAt.toISOString(),
    completedAt: row.completedAt ? row.completedAt.toISOString() : null,
  };
}

export class PostgresRepository implements AppRepository {
  async getProfileById(id: string): Promise<UserProfile | null> {
    const db = getDb();
    const rows = await db.select().from(profiles).where(eq(profiles.id, id)).limit(1);
    return rows[0] ? mapProfile(rows[0]) : null;
  }

  async getProfileByEmail(email: string): Promise<UserProfile | null> {
    const db = getDb();
    const rows = await db.select().from(profiles).where(eq(profiles.email, email.toLowerCase())).limit(1);
    return rows[0] ? mapProfile(rows[0]) : null;
  }

  async upsertProfile(input: {
    id: string;
    email: string;
    displayName: string;
    role?: 'student' | 'admin';
  }): Promise<UserProfile> {
    const db = getDb();
    const normalizedEmail = input.email.toLowerCase();
    const adminSet = new Set(getEnvAdminEmails());
    const role = input.role ?? (adminSet.has(normalizedEmail) ? 'admin' : 'student');

    const rows = await db
      .insert(profiles)
      .values({
        id: input.id,
        email: normalizedEmail,
        displayName: input.displayName,
        role,
      })
      .onConflictDoUpdate({
        target: profiles.id,
        set: {
          email: normalizedEmail,
          updatedAt: new Date(),
        },
      })
      .returning();

    return mapProfile(rows[0]!);
  }

  async updateProfilePreferences(
    userId: string,
    prefs: { displayName?: string; preferredFontSize?: 'sm' | 'md' | 'lg'; targetExamDate?: string | null },
  ): Promise<UserProfile | null> {
    const db = getDb();
    const updatePayload: Partial<typeof profiles.$inferInsert> = {
      updatedAt: new Date(),
    };
    if (prefs.displayName !== undefined) updatePayload.displayName = prefs.displayName;
    if (prefs.preferredFontSize !== undefined) updatePayload.preferredFontSize = prefs.preferredFontSize;
    if (prefs.targetExamDate !== undefined) updatePayload.targetExamDate = prefs.targetExamDate;

    const rows = await db
      .update(profiles)
      .set(updatePayload)
      .where(eq(profiles.id, userId))
      .returning();

    return rows[0] ? mapProfile(rows[0]) : null;
  }

  async isEmailAuthorized(email: string): Promise<{ allowed: boolean; role: 'student' | 'admin' }> {
    const normalized = email.toLowerCase().trim();
    const envAdmins = new Set(getEnvAdminEmails());
    const envAllowed = new Set([...getEnvAllowedEmails(), ...envAdmins]);

    if (envAllowed.has(normalized)) {
      return { allowed: true, role: envAdmins.has(normalized) ? 'admin' : 'student' };
    }

    const db = getDb();
    const dbRows = await db.select().from(allowedEmails).where(eq(allowedEmails.email, normalized)).limit(1);
    if (dbRows[0]) {
      return { allowed: true, role: dbRows[0].role };
    }

    if (!isPrivateAccessOnly()) {
      return { allowed: true, role: envAdmins.has(normalized) ? 'admin' : 'student' };
    }

    return { allowed: false, role: 'student' };
  }

  async listAllowedEmails(): Promise<AllowedEmailRecord[]> {
    const db = getDb();
    const rows = await db.select().from(allowedEmails).orderBy(desc(allowedEmails.createdAt));
    return rows.map((r) => ({
      email: r.email,
      role: r.role,
      note: r.note,
      createdAt: r.createdAt.toISOString(),
    }));
  }

  async addAllowedEmail(email: string, role: 'student' | 'admin', note?: string): Promise<AllowedEmailRecord> {
    const db = getDb();
    const normalized = email.toLowerCase().trim();
    const rows = await db
      .insert(allowedEmails)
      .values({ email: normalized, role, note: note ?? null })
      .onConflictDoUpdate({
        target: allowedEmails.email,
        set: { role, note: note ?? null },
      })
      .returning();
    const row = rows[0]!;
    return {
      email: row.email,
      role: row.role,
      note: row.note,
      createdAt: row.createdAt.toISOString(),
    };
  }

  async removeAllowedEmail(email: string): Promise<void> {
    const db = getDb();
    await db.delete(allowedEmails).where(eq(allowedEmails.email, email.toLowerCase().trim()));
  }

  async listExtraCuratedQuestions(): Promise<Question[]> {
    const db = getDb();
    const rows = await db.select().from(curatedQuestions).where(eq(curatedQuestions.isActive, true));
    return rows.map((r) => ({
      id: r.id,
      source: 'curated',
      category: r.category as CategoryId,
      subcategory: r.subcategory as SubcategoryId,
      difficulty: (r.difficulty === 1 || r.difficulty === 2 || r.difficulty === 3 ? r.difficulty : 2) as Difficulty,
      passageTitle: r.passageTitle ?? undefined,
      passage: r.passage ?? undefined,
      prompt: r.prompt,
      stimulusText: r.stimulusText ?? undefined,
      options: r.optionsJson as [QuestionOption, QuestionOption, QuestionOption, QuestionOption],
      correctOptionId: r.correctOptionId,
      explanation: r.explanation,
    }));
  }

  async createExamSession(input: {
    userId: string;
    config: ExamConfig;
    seed: string;
    questions: Question[];
  }): Promise<ExamSessionRecord> {
    const db = getDb();
    const rows = await db
      .insert(examSessions)
      .values({
        userId: input.userId,
        mode: input.config.mode,
        title: input.config.title,
        seed: input.seed,
        penaltyMode: input.config.penaltyMode,
        status: 'in_progress',
        configJson: input.config,
        questionsJson: input.questions,
        answersJson: [],
        summaryJson: null,
        durationSeconds: input.config.durationSeconds,
        elapsedSeconds: 0,
        totalQuestions: input.questions.length,
      })
      .returning();
    return mapExamSession(rows[0]!);
  }

  async getExamSession(id: string, userId: string): Promise<ExamSessionRecord | null> {
    const db = getDb();
    const rows = await db
      .select()
      .from(examSessions)
      .where(and(eq(examSessions.id, id), eq(examSessions.userId, userId)))
      .limit(1);
    return rows[0] ? mapExamSession(rows[0]) : null;
  }

  async listExamSessions(userId: string, limit = 50): Promise<ExamSessionRecord[]> {
    const db = getDb();
    const rows = await db
      .select()
      .from(examSessions)
      .where(eq(examSessions.userId, userId))
      .orderBy(desc(examSessions.startedAt))
      .limit(limit);
    return rows.map(mapExamSession);
  }

  async saveExamProgress(
    id: string,
    userId: string,
    answers: ExamAnswerInput[],
    elapsedSeconds: number,
  ): Promise<ExamSessionRecord | null> {
    const db = getDb();
    const rows = await db
      .update(examSessions)
      .set({ answersJson: answers, elapsedSeconds })
      .where(and(eq(examSessions.id, id), eq(examSessions.userId, userId), eq(examSessions.status, 'in_progress')))
      .returning();
    return rows[0] ? mapExamSession(rows[0]) : null;
  }

  async completeExamSession(
    id: string,
    userId: string,
    answers: ExamAnswerInput[],
    elapsedSeconds: number,
    summary: ExamScoreSummary,
  ): Promise<ExamSessionRecord | null> {
    const db = getDb();
    const rows = await db
      .update(examSessions)
      .set({
        status: 'completed',
        answersJson: answers,
        summaryJson: summary,
        elapsedSeconds,
        correctCount: summary.correct,
        wrongCount: summary.wrong,
        unansweredCount: summary.unanswered,
        netPoints: summary.netPoints,
        scoreOver10: summary.scoreOver10,
        completedAt: new Date(),
      })
      .where(and(eq(examSessions.id, id), eq(examSessions.userId, userId)))
      .returning();
    return rows[0] ? mapExamSession(rows[0]) : null;
  }

  async deleteExamSession(id: string, userId: string): Promise<void> {
    const db = getDb();
    await db.delete(examSessions).where(and(eq(examSessions.id, id), eq(examSessions.userId, userId)));
  }

  async listUserQuestionStats(userId: string): Promise<UserQuestionStatRecord[]> {
    const db = getDb();
    const rows = await db
      .select()
      .from(userQuestionStats)
      .where(eq(userQuestionStats.userId, userId))
      .orderBy(desc(userQuestionStats.lastAnsweredAt));
    return rows.map((r) => ({
      userId: r.userId,
      questionId: r.questionId,
      category: r.category as CategoryId,
      subcategory: r.subcategory as SubcategoryId,
      questionSnapshot: r.questionSnapshot,
      timesSeen: r.timesSeen,
      timesCorrect: r.timesCorrect,
      timesWrong: r.timesWrong,
      needsReview: r.needsReview,
      isFavorite: r.isFavorite,
      lastAnsweredAt: r.lastAnsweredAt.toISOString(),
    }));
  }

  async getSeenQuestionIds(userId: string): Promise<string[]> {
    const db = getDb();
    const rows = await db
      .select({ questionId: userQuestionStats.questionId })
      .from(userQuestionStats)
      .where(eq(userQuestionStats.userId, userId));
    return rows.map((r) => r.questionId);
  }

  async recordQuestionOutcomes(
    userId: string,
    outcomes: Array<{ question: Question; status: 'correct' | 'wrong' | 'unanswered' }>,
  ): Promise<void> {
    if (outcomes.length === 0) return;
    const db = getDb();

    for (const item of outcomes) {
      const isCorrect = item.status === 'correct' ? 1 : 0;
      const isWrong = item.status === 'wrong' ? 1 : 0;
      const needsReview = item.status === 'wrong';

      await db
        .insert(userQuestionStats)
        .values({
          userId,
          questionId: item.question.id,
          category: item.question.category,
          subcategory: item.question.subcategory,
          questionSnapshot: item.question,
          timesSeen: 1,
          timesCorrect: isCorrect,
          timesWrong: isWrong,
          needsReview,
          isFavorite: false,
          lastAnsweredAt: new Date(),
        })
        .onConflictDoUpdate({
          target: [userQuestionStats.userId, userQuestionStats.questionId],
          set: {
            questionSnapshot: item.question,
            timesSeen: sql`${userQuestionStats.timesSeen} + 1`,
            timesCorrect: sql`${userQuestionStats.timesCorrect} + ${isCorrect}`,
            timesWrong: sql`${userQuestionStats.timesWrong} + ${isWrong}`,
            needsReview:
              item.status === 'wrong'
                ? true
                : item.status === 'correct'
                  ? false
                  : userQuestionStats.needsReview,
            lastAnsweredAt: new Date(),
          },
        });
    }
  }

  async toggleFavorite(userId: string, question: Question): Promise<{ isFavorite: boolean }> {
    const db = getDb();
    const existing = await db
      .select()
      .from(userQuestionStats)
      .where(and(eq(userQuestionStats.userId, userId), eq(userQuestionStats.questionId, question.id)))
      .limit(1);

    if (existing[0]) {
      const next = !existing[0].isFavorite;
      await db
        .update(userQuestionStats)
        .set({ isFavorite: next, questionSnapshot: question })
        .where(and(eq(userQuestionStats.userId, userId), eq(userQuestionStats.questionId, question.id)));
      return { isFavorite: next };
    }

    await db.insert(userQuestionStats).values({
      userId,
      questionId: question.id,
      category: question.category,
      subcategory: question.subcategory,
      questionSnapshot: question,
      timesSeen: 0,
      timesCorrect: 0,
      timesWrong: 0,
      needsReview: false,
      isFavorite: true,
      lastAnsweredAt: new Date(),
    });
    return { isFavorite: true };
  }

  async markReviewed(userId: string, questionId: string): Promise<void> {
    const db = getDb();
    await db
      .update(userQuestionStats)
      .set({ needsReview: false })
      .where(and(eq(userQuestionStats.userId, userId), eq(userQuestionStats.questionId, questionId)));
  }

  async createQuestionReport(input: {
    userId: string;
    question: Question;
    reason: string;
    comment?: string;
  }): Promise<QuestionReportRecord> {
    const db = getDb();
    const rows = await db
      .insert(questionReports)
      .values({
        userId: input.userId,
        questionId: input.question.id,
        category: input.question.category,
        subcategory: input.question.subcategory,
        reason: input.reason,
        comment: input.comment ?? null,
        questionSnapshot: input.question,
        status: 'open',
      })
      .returning();
    const row = rows[0]!;
    return {
      id: row.id,
      userId: row.userId,
      questionId: row.questionId,
      category: row.category,
      subcategory: row.subcategory,
      reason: row.reason,
      comment: row.comment,
      questionSnapshot: row.questionSnapshot ?? null,
      status: row.status,
      createdAt: row.createdAt.toISOString(),
    };
  }

  async listQuestionReports(limit = 50): Promise<QuestionReportRecord[]> {
    const db = getDb();
    const rows = await db.select().from(questionReports).orderBy(desc(questionReports.createdAt)).limit(limit);
    return rows.map((row) => ({
      id: row.id,
      userId: row.userId,
      questionId: row.questionId,
      category: row.category,
      subcategory: row.subcategory,
      reason: row.reason,
      comment: row.comment,
      questionSnapshot: row.questionSnapshot ?? null,
      status: row.status,
      createdAt: row.createdAt.toISOString(),
    }));
  }

  async createCompetencySession(input: {
    userId: string;
    title: string;
    blockCount: number;
    durationSeconds: number;
  }): Promise<CompetencySessionRecord> {
    const db = getDb();
    const rows = await db
      .insert(competencySessions)
      .values({
        userId: input.userId,
        title: input.title,
        blockCount: input.blockCount,
        durationSeconds: input.durationSeconds,
        elapsedSeconds: 0,
        status: 'in_progress',
        answersJson: [],
        resultJson: null,
      })
      .returning();
    return mapCompetencySession(rows[0]!);
  }

  async getCompetencySession(id: string, userId: string): Promise<CompetencySessionRecord | null> {
    const db = getDb();
    const rows = await db
      .select()
      .from(competencySessions)
      .where(and(eq(competencySessions.id, id), eq(competencySessions.userId, userId)))
      .limit(1);
    return rows[0] ? mapCompetencySession(rows[0]) : null;
  }

  async listCompetencySessions(userId: string, limit = 30): Promise<CompetencySessionRecord[]> {
    const db = getDb();
    const rows = await db
      .select()
      .from(competencySessions)
      .where(eq(competencySessions.userId, userId))
      .orderBy(desc(competencySessions.startedAt))
      .limit(limit);
    return rows.map(mapCompetencySession);
  }

  async saveCompetencyProgress(
    id: string,
    userId: string,
    answers: CompetencyTriadAnswer[],
    elapsedSeconds: number,
  ): Promise<CompetencySessionRecord | null> {
    const db = getDb();
    const rows = await db
      .update(competencySessions)
      .set({ answersJson: answers, elapsedSeconds })
      .where(and(eq(competencySessions.id, id), eq(competencySessions.userId, userId), eq(competencySessions.status, 'in_progress')))
      .returning();
    return rows[0] ? mapCompetencySession(rows[0]) : null;
  }

  async completeCompetencySession(
    id: string,
    userId: string,
    answers: CompetencyTriadAnswer[],
    elapsedSeconds: number,
    result: CompetencyEvaluationResult,
  ): Promise<CompetencySessionRecord | null> {
    const db = getDb();
    const rows = await db
      .update(competencySessions)
      .set({
        status: 'completed',
        answersJson: answers,
        resultJson: result,
        elapsedSeconds,
        overallScoreOver20: result.overallScoreOver20,
        consistencyIndex: result.consistencyIndex,
        completedAt: new Date(),
      })
      .where(and(eq(competencySessions.id, id), eq(competencySessions.userId, userId)))
      .returning();
    return rows[0] ? mapCompetencySession(rows[0]) : null;
  }
}

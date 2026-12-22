import {
  boolean,
  doublePrecision,
  index,
  integer,
  jsonb,
  pgTable,
  primaryKey,
  text,
  timestamp,
  uuid,
} from 'drizzle-orm/pg-core';
import type {
  CompetencyEvaluationResult,
  CompetencyTriadAnswer,
  ExamAnswerInput,
  ExamConfig,
  ExamScoreSummary,
  Question,
  QuestionOption,
} from '@psico/engine';

export const profiles = pgTable('profiles', {
  id: uuid('id').primaryKey(),
  email: text('email').notNull().unique(),
  displayName: text('display_name').notNull(),
  role: text('role').$type<'student' | 'admin'>().notNull().default('student'),
  preferredFontSize: text('preferred_font_size').$type<'sm' | 'md' | 'lg'>().notNull().default('md'),
  targetExamDate: text('target_exam_date'),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
});

export const allowedEmails = pgTable('allowed_emails', {
  email: text('email').primaryKey(),
  role: text('role').$type<'student' | 'admin'>().notNull().default('student'),
  note: text('note'),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
});

export const curatedQuestions = pgTable(
  'curated_questions',
  {
    id: text('id').primaryKey(),
    category: text('category').notNull(),
    subcategory: text('subcategory').notNull(),
    difficulty: integer('difficulty').notNull().default(2),
    passageTitle: text('passage_title'),
    passage: text('passage'),
    prompt: text('prompt').notNull(),
    stimulusText: text('stimulus_text'),
    optionsJson: jsonb('options_json').$type<QuestionOption[]>().notNull(),
    correctOptionId: text('correct_option_id').$type<'a' | 'b' | 'c' | 'd'>().notNull(),
    explanation: text('explanation').notNull(),
    isActive: boolean('is_active').notNull().default(true),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [index('idx_curated_questions_cat_sub').on(table.category, table.subcategory)],
);

export const examSessions = pgTable(
  'exam_sessions',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    userId: uuid('user_id')
      .notNull()
      .references(() => profiles.id, { onDelete: 'cascade' }),
    mode: text('mode').notNull(),
    title: text('title').notNull(),
    seed: text('seed').notNull(),
    penaltyMode: text('penalty_mode').notNull().default('none'),
    status: text('status').$type<'in_progress' | 'completed'>().notNull().default('in_progress'),
    configJson: jsonb('config_json').$type<ExamConfig>().notNull(),
    questionsJson: jsonb('questions_json').$type<Question[]>().notNull(),
    answersJson: jsonb('answers_json').$type<ExamAnswerInput[]>().notNull().default([]),
    summaryJson: jsonb('summary_json').$type<ExamScoreSummary | null>(),
    durationSeconds: integer('duration_seconds').notNull(),
    elapsedSeconds: integer('elapsed_seconds').notNull().default(0),
    totalQuestions: integer('total_questions').notNull(),
    correctCount: integer('correct_count').notNull().default(0),
    wrongCount: integer('wrong_count').notNull().default(0),
    unansweredCount: integer('unanswered_count').notNull().default(0),
    netPoints: doublePrecision('net_points').notNull().default(0),
    scoreOver10: doublePrecision('score_over_10').notNull().default(0),
    startedAt: timestamp('started_at', { withTimezone: true }).defaultNow().notNull(),
    completedAt: timestamp('completed_at', { withTimezone: true }),
  },
  (table) => [
    index('idx_exam_sessions_user_started').on(table.userId, table.startedAt),
    index('idx_exam_sessions_user_status').on(table.userId, table.status),
  ],
);

export const userQuestionStats = pgTable(
  'user_question_stats',
  {
    userId: uuid('user_id')
      .notNull()
      .references(() => profiles.id, { onDelete: 'cascade' }),
    questionId: text('question_id').notNull(),
    category: text('category').notNull(),
    subcategory: text('subcategory').notNull(),
    questionSnapshot: jsonb('question_snapshot').$type<Question>().notNull(),
    timesSeen: integer('times_seen').notNull().default(0),
    timesCorrect: integer('times_correct').notNull().default(0),
    timesWrong: integer('times_wrong').notNull().default(0),
    needsReview: boolean('needs_review').notNull().default(false),
    isFavorite: boolean('is_favorite').notNull().default(false),
    lastAnsweredAt: timestamp('last_answered_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    primaryKey({ columns: [table.userId, table.questionId] }),
    index('idx_user_q_stats_review').on(table.userId, table.needsReview),
    index('idx_user_q_stats_fav').on(table.userId, table.isFavorite),
  ],
);

export const questionReports = pgTable(
  'question_reports',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    userId: uuid('user_id')
      .notNull()
      .references(() => profiles.id, { onDelete: 'cascade' }),
    questionId: text('question_id').notNull(),
    category: text('category').notNull(),
    subcategory: text('subcategory').notNull(),
    reason: text('reason').notNull(),
    comment: text('comment'),
    questionSnapshot: jsonb('question_snapshot').$type<Question>(),
    status: text('status').$type<'open' | 'resolved'>().notNull().default('open'),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [index('idx_question_reports_status').on(table.status, table.createdAt)],
);

export const competencySessions = pgTable(
  'competency_sessions',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    userId: uuid('user_id')
      .notNull()
      .references(() => profiles.id, { onDelete: 'cascade' }),
    title: text('title').notNull(),
    blockCount: integer('block_count').notNull(),
    durationSeconds: integer('duration_seconds').notNull(),
    elapsedSeconds: integer('elapsed_seconds').notNull().default(0),
    status: text('status').$type<'in_progress' | 'completed'>().notNull().default('in_progress'),
    answersJson: jsonb('answers_json').$type<CompetencyTriadAnswer[]>().notNull().default([]),
    resultJson: jsonb('result_json').$type<CompetencyEvaluationResult | null>(),
    overallScoreOver20: doublePrecision('overall_score_over_20').notNull().default(0),
    consistencyIndex: integer('consistency_index').notNull().default(0),
    startedAt: timestamp('started_at', { withTimezone: true }).defaultNow().notNull(),
    completedAt: timestamp('completed_at', { withTimezone: true }),
  },
  (table) => [index('idx_competency_sessions_user').on(table.userId, table.startedAt)],
);

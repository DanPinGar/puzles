import type {
  CategoryId,
  CompetencyEvaluationResult,
  CompetencyTriadAnswer,
  ExamAnswerInput,
  ExamConfig,
  ExamScoreSummary,
  PenaltyMode,
  Question,
  SubcategoryId,
} from '@psico/engine';

export interface UserProfile {
  id: string;
  email: string;
  displayName: string;
  role: 'student' | 'admin';
  preferredFontSize: 'sm' | 'md' | 'lg';
  targetExamDate: string | null;
  createdAt: string;
}

export interface AllowedEmailRecord {
  email: string;
  role: 'student' | 'admin';
  note: string | null;
  createdAt: string;
}

export interface ExamSessionRecord {
  id: string;
  userId: string;
  mode: string;
  title: string;
  seed: string;
  penaltyMode: PenaltyMode;
  status: 'in_progress' | 'completed';
  config: ExamConfig;
  questions: Question[];
  answers: ExamAnswerInput[];
  summary: ExamScoreSummary | null;
  durationSeconds: number;
  elapsedSeconds: number;
  totalQuestions: number;
  correctCount: number;
  wrongCount: number;
  unansweredCount: number;
  netPoints: number;
  scoreOver10: number;
  startedAt: string;
  completedAt: string | null;
}

export interface UserQuestionStatRecord {
  userId: string;
  questionId: string;
  category: CategoryId;
  subcategory: SubcategoryId;
  questionSnapshot: Question;
  timesSeen: number;
  timesCorrect: number;
  timesWrong: number;
  needsReview: boolean;
  isFavorite: boolean;
  lastAnsweredAt: string;
}

export interface QuestionReportRecord {
  id: string;
  userId: string;
  questionId: string;
  category: string;
  subcategory: string;
  reason: string;
  comment: string | null;
  questionSnapshot: Question | null;
  status: 'open' | 'resolved';
  createdAt: string;
}

export interface CompetencySessionRecord {
  id: string;
  userId: string;
  title: string;
  blockCount: number;
  durationSeconds: number;
  elapsedSeconds: number;
  status: 'in_progress' | 'completed';
  answers: CompetencyTriadAnswer[];
  result: CompetencyEvaluationResult | null;
  overallScoreOver20: number;
  consistencyIndex: number;
  startedAt: string;
  completedAt: string | null;
}

export interface AppRepository {
  // Profiles & access control
  getProfileById(id: string): Promise<UserProfile | null>;
  getProfileByEmail(email: string): Promise<UserProfile | null>;
  upsertProfile(profile: {
    id: string;
    email: string;
    displayName: string;
    role?: 'student' | 'admin';
  }): Promise<UserProfile>;
  updateProfilePreferences(
    userId: string,
    prefs: { displayName?: string; preferredFontSize?: 'sm' | 'md' | 'lg'; targetExamDate?: string | null },
  ): Promise<UserProfile | null>;
  isEmailAuthorized(email: string): Promise<{ allowed: boolean; role: 'student' | 'admin' }>;
  listAllowedEmails(): Promise<AllowedEmailRecord[]>;
  addAllowedEmail(email: string, role: 'student' | 'admin', note?: string): Promise<AllowedEmailRecord>;
  removeAllowedEmail(email: string): Promise<void>;

  // Extra curated questions stored in DB
  listExtraCuratedQuestions(): Promise<Question[]>;

  // Exam sessions
  createExamSession(input: {
    userId: string;
    config: ExamConfig;
    seed: string;
    questions: Question[];
  }): Promise<ExamSessionRecord>;
  getExamSession(id: string, userId: string): Promise<ExamSessionRecord | null>;
  listExamSessions(userId: string, limit?: number): Promise<ExamSessionRecord[]>;
  saveExamProgress(
    id: string,
    userId: string,
    answers: ExamAnswerInput[],
    elapsedSeconds: number,
  ): Promise<ExamSessionRecord | null>;
  completeExamSession(
    id: string,
    userId: string,
    answers: ExamAnswerInput[],
    elapsedSeconds: number,
    summary: ExamScoreSummary,
  ): Promise<ExamSessionRecord | null>;
  deleteExamSession(id: string, userId: string): Promise<void>;

  // Question stats (mistakes & favorites)
  listUserQuestionStats(userId: string): Promise<UserQuestionStatRecord[]>;
  getSeenQuestionIds(userId: string): Promise<string[]>;
  recordQuestionOutcomes(
    userId: string,
    outcomes: Array<{ question: Question; status: 'correct' | 'wrong' | 'unanswered' }>,
  ): Promise<void>;
  toggleFavorite(userId: string, question: Question): Promise<{ isFavorite: boolean }>;
  markReviewed(userId: string, questionId: string): Promise<void>;

  // Reports
  createQuestionReport(input: {
    userId: string;
    question: Question;
    reason: string;
    comment?: string;
  }): Promise<QuestionReportRecord>;
  listQuestionReports(limit?: number): Promise<QuestionReportRecord[]>;

  // Competency sessions (Tragsa)
  createCompetencySession(input: {
    userId: string;
    title: string;
    blockCount: number;
    durationSeconds: number;
  }): Promise<CompetencySessionRecord>;
  getCompetencySession(id: string, userId: string): Promise<CompetencySessionRecord | null>;
  listCompetencySessions(userId: string, limit?: number): Promise<CompetencySessionRecord[]>;
  saveCompetencyProgress(
    id: string,
    userId: string,
    answers: CompetencyTriadAnswer[],
    elapsedSeconds: number,
  ): Promise<CompetencySessionRecord | null>;
  completeCompetencySession(
    id: string,
    userId: string,
    answers: CompetencyTriadAnswer[],
    elapsedSeconds: number,
    result: CompetencyEvaluationResult,
  ): Promise<CompetencySessionRecord | null>;
}

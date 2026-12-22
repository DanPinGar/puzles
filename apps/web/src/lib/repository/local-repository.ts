import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import type {
  CompetencyEvaluationResult,
  CompetencyTriadAnswer,
  ExamAnswerInput,
  ExamConfig,
  ExamScoreSummary,
  Question,
} from '@psico/engine';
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

export interface LocalUserCredential {
  userId: string;
  email: string;
  passwordHash: string;
}

interface LocalStoreData {
  profiles: UserProfile[];
  credentials: LocalUserCredential[];
  allowedEmails: AllowedEmailRecord[];
  examSessions: ExamSessionRecord[];
  userQuestionStats: UserQuestionStatRecord[];
  questionReports: QuestionReportRecord[];
  competencySessions: CompetencySessionRecord[];
}

function getStoreFilePath(): string {
  // Store inside workspace root .local-data/store.json (gitignored)
  const dir = path.resolve(process.cwd(), '.local-data');
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
  return path.join(dir, 'store.json');
}

function hashPassword(password: string, salt?: string): string {
  const s = salt ?? crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, s, 64).toString('hex');
  return `${s}:${derived}`;
}

export function verifyPassword(password: string, storedHash: string): boolean {
  const [salt, expected] = storedHash.split(':');
  if (!salt || !expected) return false;
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return crypto.timingSafeEqual(Buffer.from(derived, 'hex'), Buffer.from(expected, 'hex'));
}

function createInitialStore(): LocalStoreData {
  const now = new Date().toISOString();
  const danielId = '11111111-1111-4111-8111-111111111111';
  const leticiaId = '22222222-2222-4222-8222-222222222222';

  return {
    profiles: [
      {
        id: danielId,
        email: 'daniel@psicotragsa.local',
        displayName: 'Daniel',
        role: 'admin',
        preferredFontSize: 'md',
        targetExamDate: null,
        createdAt: now,
      },
      {
        id: leticiaId,
        email: 'leticia@psicotragsa.local',
        displayName: 'Leticia',
        role: 'student',
        preferredFontSize: 'md',
        targetExamDate: null,
        createdAt: now,
      },
    ],
    credentials: [
      {
        userId: danielId,
        email: 'daniel@psicotragsa.local',
        passwordHash: hashPassword('pink'),
      },
      {
        userId: leticiaId,
        email: 'leticia@psicotragsa.local',
        passwordHash: hashPassword('panf'),
      },
    ],
    allowedEmails: [
      {
        email: 'daniel@psicotragsa.local',
        role: 'admin',
        note: 'Cuenta principal (Daniel)',
        createdAt: now,
      },
      {
        email: 'leticia@psicotragsa.local',
        role: 'student',
        note: 'Cuenta principal (Leticia)',
        createdAt: now,
      },
    ],
    examSessions: [],
    userQuestionStats: [],
    questionReports: [],
    competencySessions: [],
  };
}

function readStore(): LocalStoreData {
  const filePath = getStoreFilePath();
  if (!fs.existsSync(filePath)) {
    const initial = createInitialStore();
    fs.writeFileSync(filePath, JSON.stringify(initial, null, 2), 'utf8');
    return initial;
  }
  try {
    const raw = fs.readFileSync(filePath, 'utf8');
    return JSON.parse(raw) as LocalStoreData;
  } catch {
    const initial = createInitialStore();
    fs.writeFileSync(filePath, JSON.stringify(initial, null, 2), 'utf8');
    return initial;
  }
}

function writeStore(data: LocalStoreData): void {
  const filePath = getStoreFilePath();
  const tmpPath = `${filePath}.tmp`;
  fs.writeFileSync(tmpPath, JSON.stringify(data, null, 2), 'utf8');
  fs.renameSync(tmpPath, filePath);
}

/**
 * Local file-backed repository used ONLY when STORAGE_MODE=local (for instant local development
 * and E2E verification before connecting Supabase credentials).
 */
export class LocalFileRepository implements AppRepository {
  async authenticateLocal(email: string, password: string): Promise<UserProfile | null> {
    const store = readStore();
    const norm = email.toLowerCase().trim();
    const shortName = norm.includes('@') ? norm.split('@')[0]! : norm;
    const cred = store.credentials.find(
      (c) => c.email === norm || c.email.split('@')[0] === shortName,
    );
    if (!cred || !verifyPassword(password, cred.passwordHash)) return null;
    return store.profiles.find((p) => p.id === cred.userId) ?? null;
  }

  async registerLocal(
    email: string,
    password: string,
    displayName: string,
    role: 'student' | 'admin',
  ): Promise<UserProfile> {
    const store = readStore();
    const norm = email.toLowerCase().trim();
    if (store.profiles.some((p) => p.email === norm)) {
      throw new Error('Ya existe una cuenta registrada con ese correo electrónico.');
    }
    const id = crypto.randomUUID();
    const profile: UserProfile = {
      id,
      email: norm,
      displayName: displayName.trim() || norm.split('@')[0]!,
      role,
      preferredFontSize: 'md',
      targetExamDate: null,
      createdAt: new Date().toISOString(),
    };
    store.profiles.push(profile);
    store.credentials.push({
      userId: id,
      email: norm,
      passwordHash: hashPassword(password),
    });
    writeStore(store);
    return profile;
  }

  async getProfileById(id: string): Promise<UserProfile | null> {
    const store = readStore();
    return store.profiles.find((p) => p.id === id) ?? null;
  }

  async getProfileByEmail(email: string): Promise<UserProfile | null> {
    const store = readStore();
    return store.profiles.find((p) => p.email === email.toLowerCase().trim()) ?? null;
  }

  async upsertProfile(input: {
    id: string;
    email: string;
    displayName: string;
    role?: 'student' | 'admin';
  }): Promise<UserProfile> {
    const store = readStore();
    const norm = input.email.toLowerCase().trim();
    const existing = store.profiles.find((p) => p.id === input.id);
    if (existing) {
      existing.email = norm;
      writeStore(store);
      return existing;
    }
    const created: UserProfile = {
      id: input.id,
      email: norm,
      displayName: input.displayName,
      role: input.role ?? 'student',
      preferredFontSize: 'md',
      targetExamDate: null,
      createdAt: new Date().toISOString(),
    };
    store.profiles.push(created);
    writeStore(store);
    return created;
  }

  async updateProfilePreferences(
    userId: string,
    prefs: { displayName?: string; preferredFontSize?: 'sm' | 'md' | 'lg'; targetExamDate?: string | null },
  ): Promise<UserProfile | null> {
    const store = readStore();
    const profile = store.profiles.find((p) => p.id === userId);
    if (!profile) return null;
    if (prefs.displayName !== undefined) profile.displayName = prefs.displayName;
    if (prefs.preferredFontSize !== undefined) profile.preferredFontSize = prefs.preferredFontSize;
    if (prefs.targetExamDate !== undefined) profile.targetExamDate = prefs.targetExamDate;
    writeStore(store);
    return profile;
  }

  async isEmailAuthorized(email: string): Promise<{ allowed: boolean; role: 'student' | 'admin' }> {
    const norm = email.toLowerCase().trim();
    const shortName = norm.includes('@') ? norm.split('@')[0]! : norm;
    const envAdmins = new Set(getEnvAdminEmails());
    const envAllowed = new Set([...getEnvAllowedEmails(), ...envAdmins]);
    if (envAllowed.has(norm) || envAllowed.has(shortName)) {
      return { allowed: true, role: envAdmins.has(norm) || envAdmins.has(shortName) ? 'admin' : 'student' };
    }
    const store = readStore();
    const found = store.allowedEmails.find(
      (a) => a.email === norm || a.email.split('@')[0] === shortName,
    );
    if (found) return { allowed: true, role: found.role };
    if (!isPrivateAccessOnly()) return { allowed: true, role: 'student' };
    return { allowed: false, role: 'student' };
  }

  async listAllowedEmails(): Promise<AllowedEmailRecord[]> {
    const store = readStore();
    return [...store.allowedEmails].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }

  async addAllowedEmail(email: string, role: 'student' | 'admin', note?: string): Promise<AllowedEmailRecord> {
    const store = readStore();
    const norm = email.toLowerCase().trim();
    const existing = store.allowedEmails.find((a) => a.email === norm);
    if (existing) {
      existing.role = role;
      existing.note = note ?? null;
      writeStore(store);
      return existing;
    }
    const rec: AllowedEmailRecord = {
      email: norm,
      role,
      note: note ?? null,
      createdAt: new Date().toISOString(),
    };
    store.allowedEmails.push(rec);
    writeStore(store);
    return rec;
  }

  async removeAllowedEmail(email: string): Promise<void> {
    const store = readStore();
    const norm = email.toLowerCase().trim();
    store.allowedEmails = store.allowedEmails.filter((a) => a.email !== norm);
    writeStore(store);
  }

  async listExtraCuratedQuestions(): Promise<Question[]> {
    return [];
  }

  async createExamSession(input: {
    userId: string;
    config: ExamConfig;
    seed: string;
    questions: Question[];
  }): Promise<ExamSessionRecord> {
    const store = readStore();
    const rec: ExamSessionRecord = {
      id: crypto.randomUUID(),
      userId: input.userId,
      mode: input.config.mode,
      title: input.config.title,
      seed: input.seed,
      penaltyMode: input.config.penaltyMode,
      status: 'in_progress',
      config: input.config,
      questions: input.questions,
      answers: [],
      summary: null,
      durationSeconds: input.config.durationSeconds,
      elapsedSeconds: 0,
      totalQuestions: input.questions.length,
      correctCount: 0,
      wrongCount: 0,
      unansweredCount: 0,
      netPoints: 0,
      scoreOver10: 0,
      startedAt: new Date().toISOString(),
      completedAt: null,
    };
    store.examSessions.push(rec);
    writeStore(store);
    return rec;
  }

  async getExamSession(id: string, userId: string): Promise<ExamSessionRecord | null> {
    const store = readStore();
    return store.examSessions.find((s) => s.id === id && s.userId === userId) ?? null;
  }

  async listExamSessions(userId: string, limit = 50): Promise<ExamSessionRecord[]> {
    const store = readStore();
    return store.examSessions
      .filter((s) => s.userId === userId)
      .sort((a, b) => b.startedAt.localeCompare(a.startedAt))
      .slice(0, limit);
  }

  async saveExamProgress(
    id: string,
    userId: string,
    answers: ExamAnswerInput[],
    elapsedSeconds: number,
  ): Promise<ExamSessionRecord | null> {
    const store = readStore();
    const rec = store.examSessions.find((s) => s.id === id && s.userId === userId && s.status === 'in_progress');
    if (!rec) return null;
    rec.answers = answers;
    rec.elapsedSeconds = elapsedSeconds;
    writeStore(store);
    return rec;
  }

  async completeExamSession(
    id: string,
    userId: string,
    answers: ExamAnswerInput[],
    elapsedSeconds: number,
    summary: ExamScoreSummary,
  ): Promise<ExamSessionRecord | null> {
    const store = readStore();
    const rec = store.examSessions.find((s) => s.id === id && s.userId === userId);
    if (!rec) return null;
    rec.status = 'completed';
    rec.answers = answers;
    rec.elapsedSeconds = elapsedSeconds;
    rec.summary = summary;
    rec.correctCount = summary.correct;
    rec.wrongCount = summary.wrong;
    rec.unansweredCount = summary.unanswered;
    rec.netPoints = summary.netPoints;
    rec.scoreOver10 = summary.scoreOver10;
    rec.completedAt = new Date().toISOString();
    writeStore(store);
    return rec;
  }

  async deleteExamSession(id: string, userId: string): Promise<void> {
    const store = readStore();
    store.examSessions = store.examSessions.filter((s) => !(s.id === id && s.userId === userId));
    writeStore(store);
  }

  async listUserQuestionStats(userId: string): Promise<UserQuestionStatRecord[]> {
    const store = readStore();
    return store.userQuestionStats
      .filter((s) => s.userId === userId)
      .sort((a, b) => b.lastAnsweredAt.localeCompare(a.lastAnsweredAt));
  }

  async getSeenQuestionIds(userId: string): Promise<string[]> {
    const store = readStore();
    return store.userQuestionStats.filter((s) => s.userId === userId).map((s) => s.questionId);
  }

  async recordQuestionOutcomes(
    userId: string,
    outcomes: Array<{ question: Question; status: 'correct' | 'wrong' | 'unanswered' }>,
  ): Promise<void> {
    if (outcomes.length === 0) return;
    const store = readStore();
    const now = new Date().toISOString();

    for (const item of outcomes) {
      const existing = store.userQuestionStats.find(
        (s) => s.userId === userId && s.questionId === item.question.id,
      );
      if (existing) {
        existing.questionSnapshot = item.question;
        existing.timesSeen += 1;
        if (item.status === 'correct') {
          existing.timesCorrect += 1;
          existing.needsReview = false;
        } else if (item.status === 'wrong') {
          existing.timesWrong += 1;
          existing.needsReview = true;
        }
        existing.lastAnsweredAt = now;
      } else {
        store.userQuestionStats.push({
          userId,
          questionId: item.question.id,
          category: item.question.category,
          subcategory: item.question.subcategory,
          questionSnapshot: item.question,
          timesSeen: 1,
          timesCorrect: item.status === 'correct' ? 1 : 0,
          timesWrong: item.status === 'wrong' ? 1 : 0,
          needsReview: item.status === 'wrong',
          isFavorite: false,
          lastAnsweredAt: now,
        });
      }
    }
    writeStore(store);
  }

  async toggleFavorite(userId: string, question: Question): Promise<{ isFavorite: boolean }> {
    const store = readStore();
    const existing = store.userQuestionStats.find(
      (s) => s.userId === userId && s.questionId === question.id,
    );
    if (existing) {
      existing.isFavorite = !existing.isFavorite;
      existing.questionSnapshot = question;
      writeStore(store);
      return { isFavorite: existing.isFavorite };
    }
    store.userQuestionStats.push({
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
      lastAnsweredAt: new Date().toISOString(),
    });
    writeStore(store);
    return { isFavorite: true };
  }

  async markReviewed(userId: string, questionId: string): Promise<void> {
    const store = readStore();
    const existing = store.userQuestionStats.find(
      (s) => s.userId === userId && s.questionId === questionId,
    );
    if (existing) {
      existing.needsReview = false;
      writeStore(store);
    }
  }

  async createQuestionReport(input: {
    userId: string;
    question: Question;
    reason: string;
    comment?: string;
  }): Promise<QuestionReportRecord> {
    const store = readStore();
    const rec: QuestionReportRecord = {
      id: crypto.randomUUID(),
      userId: input.userId,
      questionId: input.question.id,
      category: input.question.category,
      subcategory: input.question.subcategory,
      reason: input.reason,
      comment: input.comment ?? null,
      questionSnapshot: input.question,
      status: 'open',
      createdAt: new Date().toISOString(),
    };
    store.questionReports.push(rec);
    writeStore(store);
    return rec;
  }

  async listQuestionReports(limit = 50): Promise<QuestionReportRecord[]> {
    const store = readStore();
    return [...store.questionReports]
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
      .slice(0, limit);
  }

  async createCompetencySession(input: {
    userId: string;
    title: string;
    blockCount: number;
    durationSeconds: number;
  }): Promise<CompetencySessionRecord> {
    const store = readStore();
    const rec: CompetencySessionRecord = {
      id: crypto.randomUUID(),
      userId: input.userId,
      title: input.title,
      blockCount: input.blockCount,
      durationSeconds: input.durationSeconds,
      elapsedSeconds: 0,
      status: 'in_progress',
      answers: [],
      result: null,
      overallScoreOver20: 0,
      consistencyIndex: 0,
      startedAt: new Date().toISOString(),
      completedAt: null,
    };
    store.competencySessions.push(rec);
    writeStore(store);
    return rec;
  }

  async getCompetencySession(id: string, userId: string): Promise<CompetencySessionRecord | null> {
    const store = readStore();
    return store.competencySessions.find((s) => s.id === id && s.userId === userId) ?? null;
  }

  async listCompetencySessions(userId: string, limit = 30): Promise<CompetencySessionRecord[]> {
    const store = readStore();
    return store.competencySessions
      .filter((s) => s.userId === userId)
      .sort((a, b) => b.startedAt.localeCompare(a.startedAt))
      .slice(0, limit);
  }

  async saveCompetencyProgress(
    id: string,
    userId: string,
    answers: CompetencyTriadAnswer[],
    elapsedSeconds: number,
  ): Promise<CompetencySessionRecord | null> {
    const store = readStore();
    const rec = store.competencySessions.find(
      (s) => s.id === id && s.userId === userId && s.status === 'in_progress',
    );
    if (!rec) return null;
    rec.answers = answers;
    rec.elapsedSeconds = elapsedSeconds;
    writeStore(store);
    return rec;
  }

  async completeCompetencySession(
    id: string,
    userId: string,
    answers: CompetencyTriadAnswer[],
    elapsedSeconds: number,
    result: CompetencyEvaluationResult,
  ): Promise<CompetencySessionRecord | null> {
    const store = readStore();
    const rec = store.competencySessions.find((s) => s.id === id && s.userId === userId);
    if (!rec) return null;
    rec.status = 'completed';
    rec.answers = answers;
    rec.elapsedSeconds = elapsedSeconds;
    rec.result = result;
    rec.overallScoreOver20 = result.overallScoreOver20;
    rec.consistencyIndex = result.consistencyIndex;
    rec.completedAt = new Date().toISOString();
    writeStore(store);
    return rec;
  }
}

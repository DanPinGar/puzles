import { describe, expect, it } from 'vitest';
import {
  CURATED_BANK,
  EXAM_PRESETS,
  GENERATED_SUBCATEGORIES,
  SUBCATEGORY_LIST,
  TRAGSA_COMPETENCY_TRIADS,
  assembleExamQuestions,
  evaluateCompetencyTest,
  generateQuestion,
  getCuratedBankStats,
  gradeExam,
  toPublicQuestion,
} from './index';
import type { CompetencyTriadAnswer, Difficulty } from './types';

describe('@psico/engine — Generadores paramétricos y SVG', () => {
  it('generates valid, deterministic questions across all 20 procedural subcategories and 3 difficulties', () => {
    expect(GENERATED_SUBCATEGORIES.length).toBe(20);

    for (const sub of GENERATED_SUBCATEGORIES) {
      for (const diff of [1, 2, 3] as Difficulty[]) {
        for (let i = 0; i < 6; i++) {
          const seed = `test-${sub}-d${diff}-${i}`;
          const q1 = generateQuestion(sub, seed, diff);
          const q2 = generateQuestion(sub, seed, diff);

          // Determinism
          expect(q1).toEqual(q2);

          // Structure & uniqueness
          expect(q1.id).toBe(`gen:${sub}:${seed}`);
          expect(q1.subcategory).toBe(sub);
          expect(q1.options).toHaveLength(4);
          expect(['a', 'b', 'c', 'd']).toContain(q1.correctOptionId);
          expect(q1.explanation.trim().length).toBeGreaterThan(10);

          const optionSignatures = q1.options.map((o) =>
            o.text ? `T:${o.text}` : `V:${JSON.stringify(o.visual)}`,
          );
          expect(new Set(optionSignatures).size).toBe(4);
        }
      }
    }
  });
});

describe('@psico/engine — Banco curado masivo en español', () => {
  it('contains over 1.000 curated questions with zero duplicates, zero FIX markers and 4 unique options each', () => {
    const stats = getCuratedBankStats();
    expect(stats.total).toBeGreaterThanOrEqual(1000);

    const ids = new Set<string>();
    for (const q of CURATED_BANK) {
      expect(ids.has(q.id)).toBe(false);
      ids.add(q.id);

      expect(q.options).toHaveLength(4);
      expect(['a', 'b', 'c', 'd']).toContain(q.correctOptionId);
      expect(q.prompt.trim().length).toBeGreaterThan(5);
      expect(q.explanation.trim().length).toBeGreaterThan(5);
      expect(q.explanation).not.toContain('FIX');

      const texts = q.options.map((o) => o.text?.trim() ?? '');
      expect(texts.every((t) => t.length > 0)).toBe(true);
      expect(new Set(texts).size).toBe(4);
    }
  });

  it('covers every single subcategory in SUBCATEGORY_LIST via either generator or curated bank', () => {
    for (const meta of SUBCATEGORY_LIST) {
      const qs = assembleExamQuestions({
        mode: 'category_practice',
        title: `Test ${meta.label}`,
        questionCount: 5,
        durationSeconds: 300,
        penaltyMode: 'none',
        subcategories: [meta.id],
        seed: `sub-${meta.id}`,
      });
      expect(qs).toHaveLength(5);
      expect(qs.every((q) => q.subcategory === meta.id)).toBe(true);
    }
  });
});

describe('@psico/engine — Ensamblador de exámenes y corrección', () => {
  it('assembles classic 30-question and Tragsa 40-question exams and grades penalties accurately', () => {
    const classic = assembleExamQuestions({ ...EXAM_PRESETS.classic_30!, seed: 'classic-seed' });
    expect(classic).toHaveLength(30);

    const tragsa = assembleExamQuestions({ ...EXAM_PRESETS.tragsa_official!, seed: 'tragsa-seed' });
    expect(tragsa).toHaveLength(40);

    // Public projection hides answers & explanations
    const pub = toPublicQuestion(tragsa[0]!);
    expect('correctOptionId' in pub).toBe(false);
    expect('explanation' in pub).toBe(false);

    // Grade: 24 correct, 6 wrong, 10 unanswered with 1/3 penalty => 24 - 2 = 22 / 40 => 5.5/10
    const answers = tragsa.map((q, idx) => {
      if (idx < 24) return { questionId: q.id, selectedOptionId: q.correctOptionId, timeSpentSeconds: 30 };
      if (idx < 30) {
        const wrong = q.options.find((o) => o.id !== q.correctOptionId)!.id;
        return { questionId: q.id, selectedOptionId: wrong, timeSpentSeconds: 25 };
      }
      return { questionId: q.id, selectedOptionId: null, timeSpentSeconds: 0 };
    });

    const { summary } = gradeExam(tragsa, answers, 'third', 1100);
    expect(summary.correct).toBe(24);
    expect(summary.wrong).toBe(6);
    expect(summary.unanswered).toBe(10);
    expect(summary.netPoints).toBe(22);
    expect(summary.scoreOver10).toBe(5.5);
    expect(summary.accuracyPct).toBe(80);
  });
});

describe('@psico/engine — Módulo Competencial Tragsa', () => {
  it('has 60 calibrated triads and detects high vs low internal consistency', () => {
    expect(TRAGSA_COMPETENCY_TRIADS).toHaveLength(60);

    // Consistent strong candidate: always selects positive as MOST and negative (if present) as LEAST
    const strongAnswers: CompetencyTriadAnswer[] = TRAGSA_COMPETENCY_TRIADS.map((t) => {
      const neg = t.statements.find((s) => s.polarity === -1);
      const pos = t.statements.filter((s) => s.polarity === 1);
      return {
        triadId: t.id,
        mostId: pos[0]!.id,
        leastId: (neg ?? pos[pos.length - 1]!).id,
      };
    });

    const strongEval = evaluateCompetencyTest(TRAGSA_COMPETENCY_TRIADS, strongAnswers);
    expect(strongEval.consistencyIndex).toBeGreaterThanOrEqual(90);
    expect(strongEval.overallScoreOver20).toBeGreaterThanOrEqual(15);
    expect(strongEval.estimatedAptitude).toBe('APTO (Perfil sólido)');

    // Contradictory candidate: flips choices on second half of consistency pairs
    const contradictoryAnswers: CompetencyTriadAnswer[] = TRAGSA_COMPETENCY_TRIADS.map((t, idx) => {
      if (idx < 12) {
        return { triadId: t.id, mostId: 'A', leastId: 'C' };
      }
      if (idx < 24) {
        return { triadId: t.id, mostId: 'C', leastId: 'A' };
      }
      return { triadId: t.id, mostId: 'B', leastId: 'C' };
    });

    const badEval = evaluateCompetencyTest(TRAGSA_COMPETENCY_TRIADS, contradictoryAnswers);
    expect(badEval.consistencyIndex).toBeLessThan(30);
    expect(badEval.estimatedAptitude).toBe('RIESGO (Revisar consistencia/perfil)');
  });
});

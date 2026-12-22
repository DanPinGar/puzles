import type { OptionVisualPayload, QuestionOption } from '../types';
import type { SeededRng } from '../rng';

export const OPTION_IDS: readonly ['a', 'b', 'c', 'd'] = ['a', 'b', 'c', 'd'];

export function buildTextOptions(
  rng: SeededRng,
  correctText: string,
  distractors: string[],
): {
  options: [QuestionOption, QuestionOption, QuestionOption, QuestionOption];
  correctOptionId: 'a' | 'b' | 'c' | 'd';
} {
  const uniqueDistractors: string[] = [];
  const seen = new Set<string>([correctText]);
  for (const d of distractors) {
    if (!seen.has(d)) {
      seen.add(d);
      uniqueDistractors.push(d);
    }
    if (uniqueDistractors.length === 3) break;
  }
  if (uniqueDistractors.length < 3) {
    throw new Error(`Not enough unique distractors for "${correctText}"`);
  }

  const tagged = rng.shuffle([
    { text: correctText, isCorrect: true },
    ...uniqueDistractors.map((text) => ({ text, isCorrect: false })),
  ]);

  let correctOptionId: 'a' | 'b' | 'c' | 'd' = 'a';
  const options = tagged.map((item, idx) => {
    const id = OPTION_IDS[idx]!;
    if (item.isCorrect) correctOptionId = id;
    return { id, text: item.text };
  }) as [QuestionOption, QuestionOption, QuestionOption, QuestionOption];

  return { options, correctOptionId };
}

export function buildVisualOptions<T extends OptionVisualPayload>(
  rng: SeededRng,
  correctVisual: T,
  distractors: T[],
  keyFn: (v: T) => string,
): {
  options: [QuestionOption, QuestionOption, QuestionOption, QuestionOption];
  correctOptionId: 'a' | 'b' | 'c' | 'd';
} {
  const uniqueDistractors: T[] = [];
  const seen = new Set<string>([keyFn(correctVisual)]);
  for (const d of distractors) {
    const k = keyFn(d);
    if (!seen.has(k)) {
      seen.add(k);
      uniqueDistractors.push(d);
    }
    if (uniqueDistractors.length === 3) break;
  }
  if (uniqueDistractors.length < 3) {
    throw new Error('Not enough unique visual distractors');
  }

  const tagged = rng.shuffle([
    { visual: correctVisual, isCorrect: true },
    ...uniqueDistractors.map((visual) => ({ visual, isCorrect: false })),
  ]);

  let correctOptionId: 'a' | 'b' | 'c' | 'd' = 'a';
  const options = tagged.map((item, idx) => {
    const id = OPTION_IDS[idx]!;
    if (item.isCorrect) correctOptionId = id;
    return { id, visual: item.visual };
  }) as unknown as [QuestionOption, QuestionOption, QuestionOption, QuestionOption];

  return { options, correctOptionId };
}

export function formatEsNumber(n: number): string {
  return new Intl.NumberFormat('es-ES', { maximumFractionDigits: 4 }).format(n);
}

export function uniqueNumericDistractors(
  rng: SeededRng,
  correct: number,
  candidates: number[],
  allowNegative = true,
  minValue?: number,
): number[] {
  const floor = minValue !== undefined ? minValue : allowNegative ? -Infinity : 0;
  const seen = new Set<number>([correct]);
  const result: number[] = [];

  for (const c of rng.shuffle(candidates)) {
    if (!Number.isFinite(c)) continue;
    if (c < floor) continue;
    if (!seen.has(c)) {
      seen.add(c);
      result.push(c);
    }
    if (result.length === 3) return result;
  }

  let delta = 1;
  while (result.length < 3) {
    for (const sign of [1, -1]) {
      const candidate = correct + sign * delta;
      if (candidate >= floor && !seen.has(candidate)) {
        seen.add(candidate);
        result.push(candidate);
        if (result.length === 3) return result;
      }
    }
    delta++;
  }
  return result;
}

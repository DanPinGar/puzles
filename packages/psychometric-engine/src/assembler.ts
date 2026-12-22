import { SUBCATEGORIES, SUBCATEGORY_LIST } from './catalog';
import { getCuratedBySubcategory, getCuratedQuestionById } from './bank';
import { canGenerateSubcategory, generateQuestion } from './generators';
import { createRng } from './rng';
import type { CategoryId, Difficulty, ExamConfig, Question, SubcategoryId } from './types';

export interface AssembleOptions {
  /** Curated question IDs recently seen by this user so we prioritize fresh ones */
  excludeIds?: string[];
  /** Additional curated questions loaded from PostgreSQL (admin-added or custom) */
  extraCuratedQuestions?: Question[];
  /** Priority pool for mistakes_review or favorites_review */
  priorityQuestions?: Question[];
}

function pickWeightedSubcategory(rng: ReturnType<typeof createRng>, pool: SubcategoryId[]): SubcategoryId {
  const weights = pool.map((id) => SUBCATEGORIES[id].weight);
  const totalWeight = weights.reduce((a, b) => a + b, 0);
  let r = rng.next() * totalWeight;
  for (let i = 0; i < pool.length; i++) {
    r -= weights[i]!;
    if (r <= 0) return pool[i]!;
  }
  return pool[pool.length - 1]!;
}

/**
 * Resolves any question by its deterministic ID (either curated or generated `gen:<subcat>:<seed>:<diff>`).
 */
export function resolveQuestionById(id: string, extraCurated?: Question[]): Question | undefined {
  const curated = getCuratedQuestionById(id);
  if (curated) return curated;

  if (extraCurated) {
    const found = extraCurated.find((q) => q.id === id);
    if (found) return found;
  }

  if (id.startsWith('gen:')) {
    const parts = id.split(':');
    const sub = parts[1] as SubcategoryId | undefined;
    const seed = parts.slice(2).join(':');
    if (sub && canGenerateSubcategory(sub) && seed) {
      return generateQuestion(sub, seed, 2);
    }
  }
  return undefined;
}

/**
 * Hybrid Exam Assembler:
 * Builds a complete, balanced, deduplicated exam mixing curated DB questions
 * and deterministic procedural/SVG generated questions.
 */
export function assembleExamQuestions(config: ExamConfig, options: AssembleOptions = {}): Question[] {
  const seed = config.seed ?? `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  const rng = createRng(`exam:${seed}`);
  const count = Math.max(1, Math.min(120, config.questionCount));

  // If reviewing mistakes or favorites, start from the provided priority pool
  if (
    (config.mode === 'mistakes_review' || config.mode === 'favorites_review') &&
    options.priorityQuestions &&
    options.priorityQuestions.length > 0
  ) {
    return rng.shuffle(options.priorityQuestions).slice(0, count);
  }

  // Determine active subcategories
  let allowedSubcategories: SubcategoryId[];
  if (config.subcategories && config.subcategories.length > 0) {
    allowedSubcategories = [...config.subcategories];
  } else if (config.categories && config.categories.length > 0) {
    const catSet = new Set<CategoryId>(config.categories);
    allowedSubcategories = SUBCATEGORY_LIST.filter((s) => catSet.has(s.category)).map((s) => s.id);
  } else {
    allowedSubcategories = SUBCATEGORY_LIST.map((s) => s.id);
  }

  if (allowedSubcategories.length === 0) {
    allowedSubcategories = SUBCATEGORY_LIST.map((s) => s.id);
  }

  // Prepare curated pools per subcategory (fresh first, then fallback)
  const excludeSet = new Set(options.excludeIds ?? []);
  const extraBySub = new Map<SubcategoryId, Question[]>();
  for (const q of options.extraCuratedQuestions ?? []) {
    const list = extraBySub.get(q.subcategory) ?? [];
    list.push(q);
    extraBySub.set(q.subcategory, list);
  }

  const curatedQueues = new Map<SubcategoryId, Question[]>();
  for (const sub of allowedSubcategories) {
    const basePool = [...getCuratedBySubcategory(sub), ...(extraBySub.get(sub) ?? [])];
    const filteredDiff =
      config.difficulty && config.difficulty !== 'mixed'
        ? basePool.filter((q) => q.difficulty === config.difficulty)
        : basePool;
    const effective = filteredDiff.length > 0 ? filteredDiff : basePool;

    const fresh = rng.shuffle(effective.filter((q) => !excludeSet.has(q.id)));
    const seen = rng.shuffle(effective.filter((q) => excludeSet.has(q.id)));
    curatedQueues.set(sub, [...fresh, ...seen]);
  }

  const result: Question[] = [];
  const usedIds = new Set<string>();
  const usedPassages = new Set<string>();
  const maxReadingInGeneral = config.mode === 'general_classic' || config.mode === 'tragsa_simulacro' ? 2 : count;
  let readingCount = 0;

  let seq = 0;
  let safety = 0;
  while (result.length < count && safety < count * 12) {
    safety++;
    seq++;

    // Choose subcategory: round-robin / weighted mix
    const sub =
      allowedSubcategories.length === 1
        ? allowedSubcategories[0]!
        : pickWeightedSubcategory(rng, allowedSubcategories);

    // Avoid flooding a general exam with too many long reading passages
    if (sub === 'comprension_lectora' && readingCount >= maxReadingInGeneral && allowedSubcategories.length > 1) {
      continue;
    }

    const diff: Difficulty =
      config.difficulty && config.difficulty !== 'mixed'
        ? config.difficulty
        : rng.pick<Difficulty>([1, 2, 2, 3]);

    if (canGenerateSubcategory(sub)) {
      const qSeed = `${seed}_${seq}_${rng.int(1000, 999999)}`;
      const q = generateQuestion(sub, qSeed, diff);
      if (!usedIds.has(q.id)) {
        usedIds.add(q.id);
        result.push(q);
      }
    } else {
      const queue = curatedQueues.get(sub) ?? [];
      let picked: Question | undefined;
      for (let i = 0; i < queue.length; i++) {
        const candidate = queue[i]!;
        if (usedIds.has(candidate.id)) continue;
        // For reading comprehension in mixed exams, prefer distinct passages
        if (
          sub === 'comprension_lectora' &&
          candidate.passageTitle &&
          usedPassages.has(candidate.passageTitle) &&
          queue.some((other) => !usedIds.has(other.id) && other.passageTitle && !usedPassages.has(other.passageTitle))
        ) {
          continue;
        }
        picked = candidate;
        queue.splice(i, 1);
        break;
      }

      if (picked) {
        usedIds.add(picked.id);
        if (picked.passageTitle) usedPassages.add(picked.passageTitle);
        if (sub === 'comprension_lectora') readingCount++;
        result.push(picked);
      }
    }
  }

  return rng.shuffle(result);
}

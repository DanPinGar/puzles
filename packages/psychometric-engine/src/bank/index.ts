import type { CategoryId, Question, SubcategoryId } from '../types';
import { ANTONIMOS_BANK, NO_SINONIMOS_BANK, SINONIMOS_BANK } from './sinonimos_antonimos';
import { ANALOGIAS_BANK, DEFINICIONES_BANK, PALABRA_INTRUSA_BANK } from './definiciones_analogias_intrusos';
import { ORTOGRAFIA_BANK } from './ortografia';
import { COMPRENSION_LECTORA_BANK } from './comprension_lectora';

export const CURATED_BANK: Question[] = [
  ...SINONIMOS_BANK,
  ...ANTONIMOS_BANK,
  ...NO_SINONIMOS_BANK,
  ...DEFINICIONES_BANK,
  ...ANALOGIAS_BANK,
  ...PALABRA_INTRUSA_BANK,
  ...ORTOGRAFIA_BANK,
  ...COMPRENSION_LECTORA_BANK,
];

const BY_ID = new Map<string, Question>();
const BY_SUBCATEGORY = new Map<SubcategoryId, Question[]>();
const BY_CATEGORY = new Map<CategoryId, Question[]>();

for (const q of CURATED_BANK) {
  BY_ID.set(q.id, q);

  const subList = BY_SUBCATEGORY.get(q.subcategory) ?? [];
  subList.push(q);
  BY_SUBCATEGORY.set(q.subcategory, subList);

  const catList = BY_CATEGORY.get(q.category) ?? [];
  catList.push(q);
  BY_CATEGORY.set(q.category, catList);
}

export function getCuratedQuestionById(id: string): Question | undefined {
  return BY_ID.get(id);
}

export function getCuratedBySubcategory(subcategory: SubcategoryId): Question[] {
  return BY_SUBCATEGORY.get(subcategory) ?? [];
}

export function getCuratedByCategory(category: CategoryId): Question[] {
  return BY_CATEGORY.get(category) ?? [];
}

export function getCuratedBankStats(): {
  total: number;
  bySubcategory: Record<string, number>;
} {
  const bySubcategory: Record<string, number> = {};
  for (const [sub, list] of BY_SUBCATEGORY.entries()) {
    bySubcategory[sub] = list.length;
  }
  return {
    total: CURATED_BANK.length,
    bySubcategory,
  };
}

export {
  SINONIMOS_BANK,
  ANTONIMOS_BANK,
  NO_SINONIMOS_BANK,
  DEFINICIONES_BANK,
  ANALOGIAS_BANK,
  PALABRA_INTRUSA_BANK,
  ORTOGRAFIA_BANK,
  COMPRENSION_LECTORA_BANK,
};

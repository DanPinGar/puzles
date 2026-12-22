import type { Difficulty, Question, SubcategoryId } from '../types';
import {
  generateClockSeries,
  generateCombinedSeries,
  generateDominoSeries,
  generateGrid2x2Series,
  generateMatrix3x3,
  generateNumericSeries,
} from './series';
import {
  generateCombinedOperations,
  generateCombinatoricsAndProblems,
  generateGeometry,
  generateHiddenOperators,
  generatePercentages,
  generateRomanNumerals,
  generateRuleOfThree,
  generateUnitsAndTime,
} from './numerical';
import {
  generateAlphabeticalOrder,
  generateNumericalAttention,
  generateVerbalAttention,
} from './administrative';
import {
  generateCubeCount,
  generateIdenticalFigures,
  generateRotatedFigure,
} from './spatial';

export type QuestionGeneratorFn = (seed: string, difficulty?: Difficulty) => Question;

export const GENERATORS: Partial<Record<SubcategoryId, QuestionGeneratorFn>> = {
  // Series
  series_numericas: generateNumericSeries,
  series_combinadas: generateCombinedSeries,
  series_relojes: generateClockSeries,
  series_dominos: generateDominoSeries,
  series_figuras_2x2: generateGrid2x2Series,
  series_matrices_3x3: generateMatrix3x3,
  // Aptitudes Numéricas
  operaciones_combinadas: generateCombinedOperations,
  numeros_romanos: generateRomanNumerals,
  porcentajes: generatePercentages,
  reglas_de_tres: generateRuleOfThree,
  operadores_ocultos: generateHiddenOperators,
  unidades_tiempo: generateUnitsAndTime,
  geometria: generateGeometry,
  combinatoria_problemas: generateCombinatoricsAndProblems,
  // Aptitudes Administrativas y Atención
  orden_alfabetico: generateAlphabeticalOrder,
  atencion_numerica: generateNumericalAttention,
  atencion_verbal: generateVerbalAttention,
  // Percepción Visual y Espacial
  figuras_identicas: generateIdenticalFigures,
  rotacion_figuras: generateRotatedFigure,
  conteo_cubos: generateCubeCount,
};

export const GENERATED_SUBCATEGORIES = Object.keys(GENERATORS) as SubcategoryId[];

export function canGenerateSubcategory(subcategory: SubcategoryId): boolean {
  return Boolean(GENERATORS[subcategory]);
}

export function generateQuestion(
  subcategory: SubcategoryId,
  seed: string,
  difficulty: Difficulty = 2,
): Question {
  const gen = GENERATORS[subcategory];
  if (!gen) {
    throw new Error(`Subcategory "${subcategory}" is curated-only and has no procedural generator.`);
  }
  return gen(seed, difficulty);
}

export * from './series';
export * from './numerical';
export * from './administrative';
export * from './spatial';

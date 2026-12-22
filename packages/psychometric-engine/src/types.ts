export type CategoryId =
  | 'series'
  | 'apt_numericas'
  | 'apt_verbales'
  | 'apt_administrativas'
  | 'apt_espacial';

export type SubcategoryId =
  // Series
  | 'series_numericas'
  | 'series_combinadas'
  | 'series_relojes'
  | 'series_dominos'
  | 'series_figuras_2x2'
  | 'series_matrices_3x3'
  // Aptitudes Numéricas
  | 'operaciones_combinadas'
  | 'numeros_romanos'
  | 'porcentajes'
  | 'reglas_de_tres'
  | 'operadores_ocultos'
  | 'unidades_tiempo'
  | 'geometria'
  | 'combinatoria_problemas'
  // Aptitudes Verbales y Ortografía
  | 'sinonimos'
  | 'antonimos'
  | 'no_sinonimos'
  | 'definiciones'
  | 'analogias'
  | 'palabra_intrusa'
  | 'ortografia'
  | 'comprension_lectora'
  // Aptitudes Administrativas y Atención
  | 'orden_alfabetico'
  | 'atencion_numerica'
  | 'atencion_verbal'
  // Percepción Visual y Espacial
  | 'figuras_identicas'
  | 'rotacion_figuras'
  | 'conteo_cubos';

export type Difficulty = 1 | 2 | 3;

export type ShapeKind = 'circle' | 'square' | 'triangle' | 'diamond';
export type ShapeFill = 'solid' | 'outline';

export interface GridSymbol {
  shape: ShapeKind;
  fill: ShapeFill;
}

/** 2x2 grid: [topLeft, topRight, bottomLeft, bottomRight] */
export type Grid2x2 = [GridSymbol, GridSymbol, GridSymbol, GridSymbol];

export interface MatrixCellSpec {
  shape: ShapeKind;
  fill: ShapeFill;
  count: 1 | 2 | 3;
  rotation: 0 | 90 | 180 | 270;
  hasDot?: boolean;
}

export interface VectorFigureSpec {
  /** Base template identifier */
  template: 's_curve_nodes' | 'arrow_flag' | 'l_bracket_dots' | 'hook_rings';
  rotation: 0 | 90 | 180 | 270;
  flipX: boolean;
  flipY: boolean;
  accentVariant: 0 | 1 | 2;
}

export interface PolyominoSpec {
  /** Occupied cells [x, y] normalized to 0..3 */
  cells: Array<[number, number]>;
  /** Highlighted marker cell [x, y] to make orientation unmistakable */
  marker: [number, number];
  /** Secondary dot cell [x, y] */
  dot?: [number, number];
}

export type PromptVisualPayload =
  | { kind: 'clock_series'; clocks: string[] }
  | { kind: 'domino_series'; tiles: Array<[number, number]> }
  | { kind: 'grid_2x2_series'; grids: Grid2x2[] }
  | { kind: 'matrix_3x3'; cells: Array<MatrixCellSpec | null> }
  | { kind: 'identical_figures'; figures: [VectorFigureSpec, VectorFigureSpec, VectorFigureSpec, VectorFigureSpec] }
  | { kind: 'rotated_figure_prompt'; target: PolyominoSpec }
  | { kind: 'cube_stack'; heights: number[][] };

export type OptionVisualPayload =
  | { kind: 'domino_tile'; top: number; bottom: number }
  | { kind: 'grid_2x2'; grid: Grid2x2 }
  | { kind: 'matrix_cell'; cell: MatrixCellSpec }
  | { kind: 'rotated_figure_option'; figure: PolyominoSpec };

export interface QuestionOption {
  id: 'a' | 'b' | 'c' | 'd';
  text?: string;
  visual?: OptionVisualPayload;
}

export interface Question {
  id: string;
  source: 'generated' | 'curated';
  category: CategoryId;
  subcategory: SubcategoryId;
  difficulty: Difficulty;
  passageTitle?: string;
  passage?: string;
  prompt: string;
  stimulusText?: string;
  visual?: PromptVisualPayload;
  options: [QuestionOption, QuestionOption, QuestionOption, QuestionOption];
  correctOptionId: 'a' | 'b' | 'c' | 'd';
  explanation: string;
}

export type PublicQuestion = Omit<Question, 'correctOptionId' | 'explanation'>;

export interface CategoryMeta {
  id: CategoryId;
  label: string;
  shortLabel: string;
  description: string;
  color: string;
  defaultWeight: number;
}

export interface SubcategoryMeta {
  id: SubcategoryId;
  category: CategoryId;
  label: string;
  description: string;
  mode: 'generated' | 'curated' | 'hybrid';
  hasVisual: boolean;
  weight: number;
}

export type PenaltyMode = 'none' | 'quarter' | 'third' | 'half';

export type ExamMode =
  | 'general_classic'
  | 'tragsa_simulacro'
  | 'category_practice'
  | 'mistakes_review'
  | 'favorites_review'
  | 'custom';

export interface ExamConfig {
  mode: ExamMode;
  title: string;
  questionCount: number;
  durationSeconds: number;
  penaltyMode: PenaltyMode;
  categories?: CategoryId[];
  subcategories?: SubcategoryId[];
  difficulty?: Difficulty | 'mixed';
  seed?: string;
}

export interface ExamAnswerInput {
  questionId: string;
  selectedOptionId: 'a' | 'b' | 'c' | 'd' | null;
  timeSpentSeconds?: number;
}

export interface GradedQuestionResult {
  question: Question;
  selectedOptionId: 'a' | 'b' | 'c' | 'd' | null;
  status: 'correct' | 'wrong' | 'unanswered';
  timeSpentSeconds: number;
}

export interface CategoryBreakdown {
  category: CategoryId;
  total: number;
  correct: number;
  wrong: number;
  unanswered: number;
  accuracyPct: number;
}

export interface SubcategoryBreakdown {
  subcategory: SubcategoryId;
  category: CategoryId;
  total: number;
  correct: number;
  wrong: number;
  unanswered: number;
  accuracyPct: number;
}

export interface ExamScoreSummary {
  total: number;
  correct: number;
  wrong: number;
  unanswered: number;
  penaltyFactor: number;
  netPoints: number;
  scoreOver10: number;
  accuracyPct: number;
  completionPct: number;
  totalTimeSeconds: number;
  avgSecondsPerQuestion: number;
  byCategory: CategoryBreakdown[];
  bySubcategory: SubcategoryBreakdown[];
}

// ============================================================================
// Módulo Prueba Competencial de Tragsa (Elección Forzosa Mejor / Peor)
// ============================================================================

export type CompetencyId =
  | 'orientacion_resultados'
  | 'trabajo_equipo'
  | 'iniciativa_proactividad'
  | 'resolucion_problemas'
  | 'autonomia_responsabilidad'
  | 'adaptabilidad_servicio';

export interface CompetencyMeta {
  id: CompetencyId;
  label: string;
  shortLabel: string;
  description: string;
  tragsaTips: string;
}

export interface CompetencyStatement {
  id: 'A' | 'B' | 'C';
  text: string;
  competency: CompetencyId;
  /** Direction weight: +1 = behavioral strength indicator, -1 = counterproductive/avoidance tendency */
  polarity: 1 | -1;
}

export interface CompetencyTriad {
  id: string;
  blockNumber: number;
  consistencyGroup?: string;
  contextTag: string;
  statements: [CompetencyStatement, CompetencyStatement, CompetencyStatement];
}

export interface CompetencyTriadAnswer {
  triadId: string;
  mostId: 'A' | 'B' | 'C';
  leastId: 'A' | 'B' | 'C';
}

export interface CompetencyScoreItem {
  competency: CompetencyId;
  label: string;
  shortLabel: string;
  rawScore: number;
  maxPossible: number;
  normalizedScore: number; // 0..100
  level: 'Muy alto' | 'Alto' | 'Medio' | 'A reforzar';
}

export interface CompetencyEvaluationResult {
  totalBlocks: number;
  answeredBlocks: number;
  consistencyIndex: number; // 0..100
  consistencyLabel: 'Excelente' | 'Buena' | 'Mejorable' | 'Inconsistente';
  estimatedAptitude: 'APTO (Perfil sólido)' | 'APTO (Con margen de mejora)' | 'RIESGO (Revisar consistencia/perfil)';
  overallScoreOver20: number; // Tragsa competencial puntúa hasta 20 puntos
  scores: CompetencyScoreItem[];
  recommendations: string[];
}

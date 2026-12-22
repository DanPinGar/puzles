import { createRng } from '../rng';
import type { Difficulty, PolyominoSpec, Question, VectorFigureSpec } from '../types';
import { buildTextOptions, buildVisualOptions, uniqueNumericDistractors } from './helpers';

// ============================================================================
// 1. FIGURAS IDÉNTICAS (4 CAJAS NUMERADAS 1, 2, 3, 4 — COMO PREGUNTA 21)
// ============================================================================
const VECTOR_TEMPLATES: readonly VectorFigureSpec['template'][] = [
  's_curve_nodes',
  'arrow_flag',
  'l_bracket_dots',
  'hook_rings',
];

const PAIR_OPTIONS = ['1 y 2', '1 y 3', '1 y 4', '2 y 3', '2 y 4', '3 y 4'] as const;

function figureKey(f: VectorFigureSpec): string {
  return `${f.template}:${f.rotation}:${f.flipX ? 1 : 0}:${f.flipY ? 1 : 0}:${f.accentVariant}`;
}

export function generateIdenticalFigures(seed: string, difficulty: Difficulty = 2): Question {
  const rng = createRng(`figuras_identicas:${seed}`);
  const template = rng.pick(VECTOR_TEMPLATES);
  const accentVariant = rng.pick<0 | 1 | 2>([0, 1, 2]);
  const baseRotation = rng.pick<0 | 90 | 180 | 270>([0, 90, 180, 270]);
  const baseFlipX = rng.bool();

  const target: VectorFigureSpec = {
    template,
    rotation: baseRotation,
    flipX: baseFlipX,
    flipY: false,
    accentVariant,
  };

  // Generate 2 distinct non-identical variants (rotations / mirrors)
  const candidates: VectorFigureSpec[] = [
    { template, rotation: (((baseRotation + 180) % 360) as 0 | 90 | 180 | 270), flipX: baseFlipX, flipY: false, accentVariant },
    { template, rotation: baseRotation, flipX: !baseFlipX, flipY: false, accentVariant },
    { template, rotation: baseRotation, flipX: baseFlipX, flipY: true, accentVariant },
    { template, rotation: (((baseRotation + 90) % 360) as 0 | 90 | 180 | 270), flipX: baseFlipX, flipY: false, accentVariant },
    { template, rotation: (((baseRotation + 270) % 360) as 0 | 90 | 180 | 270), flipX: !baseFlipX, flipY: false, accentVariant },
  ];

  const uniqueDistractors: VectorFigureSpec[] = [];
  const seen = new Set<string>([figureKey(target)]);
  for (const c of rng.shuffle(candidates)) {
    const k = figureKey(c);
    if (!seen.has(k)) {
      seen.add(k);
      uniqueDistractors.push(c);
    }
    if (uniqueDistractors.length === 2) break;
  }

  // Pick which pair of slots (1..4) holds the identical target figures
  const slotIndices = rng.shuffle([0, 1, 2, 3]);
  const pairSlots = [slotIndices[0]!, slotIndices[1]!].sort((a, b) => a - b);
  const figures: VectorFigureSpec[] = new Array(4);
  figures[pairSlots[0]!] = { ...target };
  figures[pairSlots[1]!] = { ...target };
  figures[slotIndices[2]!] = uniqueDistractors[0]!;
  figures[slotIndices[3]!] = uniqueDistractors[1]!;

  const correctPair = `${pairSlots[0]! + 1} y ${pairSlots[1]! + 1}`;
  const otherPairs = rng.sample(
    PAIR_OPTIONS.filter((p) => p !== correctPair),
    3,
  );
  const { options, correctOptionId } = buildTextOptions(rng, correctPair, otherPairs);

  return {
    id: `gen:figuras_identicas:${seed}`,
    source: 'generated',
    category: 'apt_espacial',
    subcategory: 'figuras_identicas',
    difficulty,
    prompt: '¿Qué dos figuras son idénticas entre sí?',
    visual: {
      kind: 'identical_figures',
      figures: figures as [VectorFigureSpec, VectorFigureSpec, VectorFigureSpec, VectorFigureSpec],
    },
    options,
    correctOptionId,
    explanation: `Al comparar la orientación exacta (sin girar ni voltear), las figuras ${correctPair} son completamente idénticas; las otras dos están giradas o invertidas en espejo.`,
  };
}

// ============================================================================
// 2. ROTACIÓN ESPACIAL (FIGURA ROTADA VS. ESPEJOS QUIRALES)
// ============================================================================
const CHIRAL_POLYOMINOES: readonly PolyominoSpec[] = [
  {
    cells: [[0, 0], [0, 1], [0, 2], [1, 2], [1, 3]],
    marker: [0, 0],
    dot: [1, 3],
  },
  {
    cells: [[1, 0], [1, 1], [0, 1], [0, 2], [0, 3]],
    marker: [1, 0],
    dot: [0, 2],
  },
  {
    cells: [[0, 0], [1, 0], [1, 1], [2, 1], [2, 2]],
    marker: [0, 0],
    dot: [2, 1],
  },
  {
    cells: [[0, 0], [0, 1], [1, 1], [2, 1], [2, 2]],
    marker: [0, 0],
    dot: [2, 2],
  },
  {
    cells: [[0, 1], [1, 1], [1, 0], [2, 0], [1, 2]],
    marker: [2, 0],
    dot: [0, 1],
  },
  {
    cells: [[0, 0], [0, 1], [0, 2], [1, 1], [2, 2]],
    marker: [0, 0],
    dot: [2, 2],
  },
];

function normalizePolyomino(p: PolyominoSpec): PolyominoSpec {
  const minX = Math.min(...p.cells.map(([x]) => x));
  const minY = Math.min(...p.cells.map(([, y]) => y));
  const cells = p.cells
    .map(([x, y]): [number, number] => [x - minX, y - minY])
    .sort((a, b) => (a[0] !== b[0] ? a[0] - b[0] : a[1] - b[1]));
  return {
    cells,
    marker: [p.marker[0] - minX, p.marker[1] - minY],
    dot: p.dot ? [p.dot[0] - minX, p.dot[1] - minY] : undefined,
  };
}

function rotatePoly90(p: PolyominoSpec): PolyominoSpec {
  // (x, y) -> (-y, x)
  return normalizePolyomino({
    cells: p.cells.map(([x, y]) => [-y, x]),
    marker: [-p.marker[1], p.marker[0]],
    dot: p.dot ? [-p.dot[1], p.dot[0]] : undefined,
  });
}

function flipPolyX(p: PolyominoSpec): PolyominoSpec {
  return normalizePolyomino({
    cells: p.cells.map(([x, y]) => [-x, y]),
    marker: [-p.marker[0], p.marker[1]],
    dot: p.dot ? [-p.dot[0], p.dot[1]] : undefined,
  });
}

function rotatePolySteps(p: PolyominoSpec, steps: number): PolyominoSpec {
  let cur = normalizePolyomino(p);
  for (let i = 0; i < ((steps % 4) + 4) % 4; i++) {
    cur = rotatePoly90(cur);
  }
  return cur;
}

function polyKey(p: PolyominoSpec): string {
  const n = normalizePolyomino(p);
  return `${n.cells.map(([x, y]) => `${x},${y}`).join('|')}|M:${n.marker[0]},${n.marker[1]}|D:${n.dot ? `${n.dot[0]},${n.dot[1]}` : ''}`;
}

export function generateRotatedFigure(seed: string, difficulty: Difficulty = 2): Question {
  const rng = createRng(`rotacion_figuras:${seed}`);
  const base = rotatePolySteps(rng.pick(CHIRAL_POLYOMINOES), rng.int(0, 3));
  const rotationSteps = rng.pick([1, 2, 3]); // 90°, 180°, 270°
  const answer = rotatePolySteps(base, rotationSteps);

  // All distractors are reflections (chirally impossible to reach by planar rotation)
  const mirrored = flipPolyX(base);
  const distractors = rng.shuffle([0, 1, 2, 3]).map((s) => rotatePolySteps(mirrored, s));

  const { options, correctOptionId } = buildVisualOptions(
    rng,
    { kind: 'rotated_figure_option', figure: answer },
    distractors.map((figure) => ({ kind: 'rotated_figure_option' as const, figure })),
    (v) => (v.kind === 'rotated_figure_option' ? polyKey(v.figure) : ''),
  );

  const degrees = rotationSteps * 90;
  return {
    id: `gen:rotacion_figuras:${seed}`,
    source: 'generated',
    category: 'apt_espacial',
    subcategory: 'rotacion_figuras',
    difficulty,
    prompt: '¿Qué opción corresponde a la figura modelo tras girarla en el plano (sin voltearla en espejo)?',
    visual: {
      kind: 'rotated_figure_prompt',
      target: base,
    },
    options,
    correctOptionId,
    explanation: `La figura correcta resulta de girar la modelo ${degrees}° en sentido horario manteniendo la posición relativa de los marcadores. Las otras tres opciones son reflejos invertidos (en espejo).`,
  };
}

// ============================================================================
// 3. CONTEO DE CUBOS 3D (ISOMÉTRICO)
// ============================================================================
export function generateCubeCount(seed: string, difficulty: Difficulty = 2): Question {
  const rng = createRng(`conteo_cubos:${seed}`);
  const size = difficulty === 1 ? 3 : 4;
  const maxHeight = difficulty === 1 ? 3 : 4;

  // Monotonically non-increasing from back-left (0,0) toward front-right (size-1, size-1)
  // so every column is unambiguously visible without hidden holes!
  const heights: number[][] = Array.from({ length: size }, () => Array.from({ length: size }, () => 0));
  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) {
      const upperRow = r > 0 ? heights[r - 1]![c]! : maxHeight;
      const upperCol = c > 0 ? heights[r]![c - 1]! : maxHeight;
      const cap = Math.min(upperRow, upperCol);
      if (r === 0 && c === 0) {
        heights[r]![c] = rng.int(Math.max(2, maxHeight - 1), maxHeight);
      } else {
        heights[r]![c] = cap === 0 ? 0 : rng.int(0, cap);
      }
    }
  }

  let total = 0;
  const layerCounts: number[] = [];
  for (let level = 1; level <= maxHeight; level++) {
    let inLayer = 0;
    for (let r = 0; r < size; r++) {
      for (let c = 0; c < size; c++) {
        if (heights[r]![c]! >= level) inLayer++;
      }
    }
    if (inLayer > 0) layerCounts.push(inLayer);
    total += inLayer;
  }

  // Ensure non-trivial stack
  if (total < 5) {
    heights[0]![0] = 3;
    heights[0]![1] = 2;
    heights[1]![0] = 2;
    heights[1]![1] = 1;
    total = heights.flat().reduce((a, b) => a + b, 0);
  }

  const distractors = uniqueNumericDistractors(rng, total, [total - 2, total - 1, total + 1, total + 2, total + 3, total - 3], false, 1);
  const { options, correctOptionId } = buildTextOptions(
    rng,
    `${total} cubos`,
    distractors.map((d) => `${d} cubos`),
  );

  const layerSummary = layerCounts.map((cnt, idx) => `nivel ${idx + 1}: ${cnt}`).join(', ');
  return {
    id: `gen:conteo_cubos:${seed}`,
    source: 'generated',
    category: 'apt_espacial',
    subcategory: 'conteo_cubos',
    difficulty,
    prompt: '¿Cuántos cubos iguales forman la siguiente figura (contando los que quedan ocultos sirviendo de apoyo)?',
    visual: {
      kind: 'cube_stack',
      heights,
    },
    options,
    correctOptionId,
    explanation: `Contando por niveles horizontales de abajo hacia arriba (${layerSummary}), la estructura contiene exactamente ${total} cubos.`,
  };
}

import { createRng } from '../rng';
import type {
  Difficulty,
  Grid2x2,
  GridSymbol,
  MatrixCellSpec,
  OptionVisualPayload,
  Question,
  ShapeFill,
  ShapeKind,
} from '../types';
import { buildTextOptions, buildVisualOptions, uniqueNumericDistractors } from './helpers';

const ALPHABET_26 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';

function mod(n: number, m: number): number {
  return ((n % m) + m) % m;
}

// ============================================================================
// 1. SERIES NUMÉRICAS
// ============================================================================
export function generateNumericSeries(seed: string, difficulty: Difficulty = 2): Question {
  const rng = createRng(`series_numericas:${seed}`);

  // Pattern selection weighted by difficulty
  const patternPool =
    difficulty === 1
      ? ['const_add', 'const_sub', 'alt_add']
      : difficulty === 2
        ? ['const_add', 'alt_add', 'increasing_diff', 'geom', 'missing_middle']
        : ['increasing_diff', 'missing_middle', 'interleaved', 'mul_add', 'geom'];

  const pattern = rng.pick(patternPool);

  let terms: number[] = [];
  let missingIndex = 4;
  let answer = 0;
  let explanation = '';

  if (pattern === 'const_add') {
    const start = rng.int(5, 140);
    const step = rng.pick([2, 3, 4, 5, 6, 7, 8, 9, 10, 12, 15, 25]);
    terms = Array.from({ length: 5 }, (_, i) => start + i * step);
    missingIndex = 4;
    answer = terms[4]!;
    explanation = `Patrón aritmético constante: +${step} en cada paso (${terms[3]} + ${step} = ${answer}).`;
  } else if (pattern === 'const_sub') {
    const step = rng.pick([3, 4, 5, 6, 7, 8, 9, 11, 12, 15]);
    const start = rng.int(step * 5 + 10, step * 5 + 90);
    terms = Array.from({ length: 5 }, (_, i) => start - i * step);
    missingIndex = 4;
    answer = terms[4]!;
    explanation = `Patrón descendente constante: −${step} en cada paso (${terms[3]} − ${step} = ${answer}).`;
  } else if (pattern === 'alt_add') {
    const start = rng.int(8, 120);
    const a = rng.pick([2, 3, 4, 5, 6, 7]);
    const b = rng.pick([4, 6, 8, 10, 12, 15].filter((v) => v !== a));
    terms = [start, start + a, start + a + b, start + 2 * a + b, start + 2 * a + 2 * b];
    missingIndex = 4;
    answer = terms[4]!;
    explanation = `Patrón alterno: +${a}, +${b}, +${a}, +${b}. Tras ${terms[3]} toca sumar ${b}: ${terms[3]} + ${b} = ${answer}.`;
  } else if (pattern === 'increasing_diff' || pattern === 'missing_middle') {
    const baseStep = rng.pick([2, 3, 4, 5, 10]);
    const start = pattern === 'missing_middle' ? rng.int(-20, 30) : rng.int(2, 40);
    terms = [start];
    for (let i = 1; i <= 4; i++) {
      terms.push(terms[i - 1]! + i * baseStep);
    }
    missingIndex = pattern === 'missing_middle' ? 3 : 4;
    answer = terms[missingIndex]!;
    const diffs = [1, 2, 3, 4].map((i) => `+${i * baseStep}`).join(' ');
    explanation = `Patrón de diferencias crecientes: ${diffs}. El término que falta es ${terms[missingIndex - 1]} + ${missingIndex * baseStep} = ${answer}.`;
  } else if (pattern === 'geom') {
    const isDiv = rng.bool(0.45);
    if (isDiv) {
      const ratio = rng.pick([2, 3]);
      const last = rng.int(2, 9);
      terms = [last * ratio ** 4, last * ratio ** 3, last * ratio ** 2, last * ratio, last];
      missingIndex = 4;
      answer = last;
      explanation = `Patrón geométrico: dividir entre ${ratio} en cada paso (${terms[3]} ÷ ${ratio} = ${answer}).`;
    } else {
      const ratio = rng.pick([2, 3]);
      const start = rng.int(2, ratio === 3 ? 5 : 12);
      terms = Array.from({ length: 5 }, (_, i) => start * ratio ** i);
      missingIndex = 4;
      answer = terms[4]!;
      explanation = `Patrón geométrico: multiplicar por ${ratio} en cada paso (${terms[3]} × ${ratio} = ${answer}).`;
    }
  } else if (pattern === 'interleaved') {
    const a0 = rng.int(4, 30);
    const da = rng.pick([3, 4, 5, 6, 8]);
    const b0 = rng.int(40, 80);
    const db = rng.pick([-3, -4, -5, 2, 7]);
    terms = [a0, b0, a0 + da, b0 + db, a0 + 2 * da, b0 + 2 * db, a0 + 3 * da];
    missingIndex = 6;
    answer = terms[6]!;
    explanation = `Dos series intercaladas: posiciones impares (+${da}: ${a0}, ${a0 + da}, ${a0 + 2 * da}, ${answer}) y pares (${db >= 0 ? `+${db}` : db}: ${b0}, ${b0 + db}, ${b0 + 2 * db}).`;
  } else {
    // mul_add: x2 + k
    const start = rng.int(2, 7);
    const k = rng.pick([-1, 1, 2, 3]);
    terms = [start];
    for (let i = 1; i <= 4; i++) {
      terms.push(terms[i - 1]! * 2 + k);
    }
    missingIndex = 4;
    answer = terms[4]!;
    const sign = k >= 0 ? `+ ${k}` : `− ${Math.abs(k)}`;
    explanation = `Patrón compuesto: multiplicar por 2 y ${k >= 0 ? 'sumar' : 'restar'} ${Math.abs(k)} en cada paso (${terms[3]} × 2 ${sign} = ${answer}).`;
  }

  const display = terms.map((v, idx) => (idx === missingIndex ? '?' : String(v))).join('  ');
  const distractors = uniqueNumericDistractors(
    rng,
    answer,
    [answer + 1, answer - 1, answer + 2, answer - 2, answer + 4, answer - 4, answer + 5, answer - 5, answer + 10, answer - 10],
    true,
  );

  const { options, correctOptionId } = buildTextOptions(
    rng,
    String(answer),
    distractors.map(String),
  );

  return {
    id: `gen:series_numericas:${seed}`,
    source: 'generated',
    category: 'series',
    subcategory: 'series_numericas',
    difficulty,
    prompt:
      missingIndex === terms.length - 1
        ? 'Seleccione la opción que continúa la serie:'
        : 'Seleccione la opción que completa la serie:',
    stimulusText: display,
    options,
    correctOptionId,
    explanation,
  };
}

// ============================================================================
// 2. SERIES COMBINADAS (ALFANUMÉRICAS)
// ============================================================================
export function generateCombinedSeries(seed: string, difficulty: Difficulty = 2): Question {
  const rng = createRng(`series_combinadas:${seed}`);
  const askPair = rng.bool(0.65);

  // Number sub-series (4 numbers)
  const numRule = rng.pick(difficulty === 1 ? ['add', 'sub'] : ['add', 'sub', 'mul', 'div']);
  let nums: number[] = [];
  let numDesc = '';

  if (numRule === 'add') {
    const start = rng.int(10, 140);
    const step = rng.pick([1, 2, 3, 4, 5, 6, 8, 10]);
    nums = [0, 1, 2, 3].map((i) => start + i * step);
    numDesc = `números +${step}`;
  } else if (numRule === 'sub') {
    const step = rng.pick([2, 3, 4, 5, 7, 10]);
    const start = rng.int(40, 120);
    nums = [0, 1, 2, 3].map((i) => start - i * step);
    numDesc = `números −${step}`;
  } else if (numRule === 'mul') {
    const ratio = rng.pick([2, 3]);
    const start = rng.int(2, ratio === 3 ? 6 : 12);
    nums = [0, 1, 2, 3].map((i) => start * ratio ** i);
    numDesc = `números ×${ratio}`;
  } else {
    const last = rng.pick([4, 6, 8, 12, 16, 24, 32]);
    nums = [last * 8, last * 4, last * 2, last];
    numDesc = 'números ÷2';
  }

  // Letter sub-series (4 letters in 26-letter alphabet)
  const letterStep = rng.pick(difficulty === 1 ? [1, -1] : [1, 2, -1, -2, 3]);
  const startLetterIdx = rng.int(0, 25);
  const letters = [0, 1, 2, 3].map((i) => ALPHABET_26[mod(startLetterIdx + i * letterStep, 26)]!);
  const letterDesc = `letras ${letterStep > 0 ? `+${letterStep}` : letterStep} (alfabeto de 26 letras, cíclico)`;

  if (askPair) {
    const stimulus = `${nums[0]} ${letters[0]}  ${nums[1]} ${letters[1]}  ${nums[2]} ${letters[2]}  ?  ?`;
    const correct = `${nums[3]}, ${letters[3]}`;
    const dNums = uniqueNumericDistractors(rng, nums[3]!, [nums[3]! + 2, nums[3]! - 2, nums[3]! + 12, nums[3]! - 12, nums[3]! + 1], true);
    const lIdx = mod(startLetterIdx + 3 * letterStep, 26);
    const dLetters = [
      ALPHABET_26[mod(lIdx + 1, 26)]!,
      ALPHABET_26[mod(lIdx - 1, 26)]!,
      ALPHABET_26[mod(lIdx + 2, 26)]!,
    ];

    const distractors = [
      `${dNums[0]}, ${dLetters[0]}`,
      `${nums[3]}, ${dLetters[1]}`,
      `${dNums[1]}, ${letters[3]}`,
      `${dNums[2]}, ${dLetters[2]}`,
    ];

    const { options, correctOptionId } = buildTextOptions(rng, correct, distractors);
    return {
      id: `gen:series_combinadas:${seed}`,
      source: 'generated',
      category: 'series',
      subcategory: 'series_combinadas',
      difficulty,
      prompt: 'Seleccione la opción que continúa la serie:',
      stimulusText: stimulus,
      options,
      correctOptionId,
      explanation: `Serie combinada intercalada: ${numDesc} (${nums.join(', ')}) y ${letterDesc} (${letters.join(', ')}). Solución: ${correct}.`,
    };
  }

  // Ask only next number (like: 256 R 128 S 64 U ?)
  const stimulus = `${nums[0]} ${letters[0]}  ${nums[1]} ${letters[1]}  ${nums[2]} ${letters[2]}  ?`;
  const correct = String(nums[3]!);
  const dNums = uniqueNumericDistractors(
    rng,
    nums[3]!,
    [nums[3]! + 2, nums[3]! - 2, nums[3]! + 4, nums[3]! - 4, nums[3]! + 5, nums[3]! - 1],
    true,
  );
  const { options, correctOptionId } = buildTextOptions(rng, correct, dNums.map(String));

  return {
    id: `gen:series_combinadas:${seed}`,
    source: 'generated',
    category: 'series',
    subcategory: 'series_combinadas',
    difficulty,
    prompt: 'Seleccione la opción que continúa la serie:',
    stimulusText: stimulus,
    options,
    correctOptionId,
    explanation: `Las posiciones impares forman la serie numérica (${numDesc}): ${nums[0]}, ${nums[1]}, ${nums[2]} → ${nums[3]}. Las letras siguen ${letterDesc}.`,
  };
}

// ============================================================================
// 3. SERIES DE RELOJES DIGITALES (SVG)
// ============================================================================
function formatClock(totalMinutes: number): string {
  const m = mod(totalMinutes, 24 * 60);
  const hh = Math.floor(m / 60);
  const mm = m % 60;
  return `${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}`;
}

export function generateClockSeries(seed: string, difficulty: Difficulty = 2): Question {
  const rng = createRng(`series_relojes:${seed}`);
  const startH = rng.int(6, 23);
  const startM = rng.pick([0, 5, 10, 15, 20, 25, 30, 35, 40, 45, 50, 55]);
  const base = startH * 60 + startM;

  const pattern = rng.pick(difficulty === 1 ? ['const', 'alt'] : ['const', 'alt', 'inc', 'const_back']);
  let times: number[] = [];
  let explanation = '';

  if (pattern === 'const') {
    const step = rng.pick([5, 10, 15, 20, 25, 30, 35, 45]);
    times = [0, 1, 2, 3, 4].map((i) => base + i * step);
    explanation = `Cada reloj avanza exactamente +${step} minutos respecto al anterior (${formatClock(times[3]!)} + ${step} min = ${formatClock(times[4]!)}).`;
  } else if (pattern === 'const_back') {
    const step = rng.pick([10, 15, 20, 25, 30]);
    times = [0, 1, 2, 3, 4].map((i) => base - i * step);
    explanation = `Cada reloj retrocede −${step} minutos respecto al anterior (${formatClock(times[3]!)} − ${step} min = ${formatClock(times[4]!)}).`;
  } else if (pattern === 'alt') {
    const a = rng.pick([5, 10, 15]);
    const b = rng.pick([10, 15, 20, 25].filter((v) => v !== a));
    times = [base, base + a, base + a + b, base + 2 * a + b, base + 2 * a + 2 * b];
    explanation = `Patrón alterno: +${a} min, +${b} min, +${a} min, +${b} min. Desde ${formatClock(times[3]!)} sumamos ${b} min → ${formatClock(times[4]!)}.`;
  } else {
    const step = rng.pick([5, 10]);
    times = [base, base + step, base + 3 * step, base + 6 * step, base + 10 * step];
    explanation = `Incrementos progresivos: +${step}, +${2 * step}, +${3 * step}, +${4 * step} min. Desde ${formatClock(times[3]!)} sumamos ${4 * step} min → ${formatClock(times[4]!)}.`;
  }

  const answerMinutes = times[4]!;
  const answerStr = formatClock(answerMinutes);
  const distractorOffsets = rng.shuffle([-15, -10, -5, 5, 10, 15, 20]);
  const distractors = distractorOffsets.map((off) => formatClock(answerMinutes + off));

  const { options, correctOptionId } = buildTextOptions(rng, answerStr, distractors);

  return {
    id: `gen:series_relojes:${seed}`,
    source: 'generated',
    category: 'series',
    subcategory: 'series_relojes',
    difficulty,
    prompt: '¿Qué reloj continúa la serie?',
    visual: {
      kind: 'clock_series',
      clocks: times.slice(0, 4).map(formatClock),
    },
    options,
    correctOptionId,
    explanation,
  };
}

// ============================================================================
// 4. SERIES DE DOMINÓS (SVG)
// ============================================================================
export function generateDominoSeries(seed: string, difficulty: Difficulty = 2): Question {
  const rng = createRng(`series_dominos:${seed}`);
  const pattern = rng.pick(difficulty === 1 ? ['parallel', 'same_step'] : ['parallel', 'zigzag', 'alt_parallel']);

  let tiles: Array<[number, number]> = [];
  let explanation = '';

  if (pattern === 'same_step') {
    const t0 = rng.int(0, 6);
    const b0 = rng.int(0, 6);
    const step = rng.pick([1, 2, -1, -2]);
    tiles = [0, 1, 2, 3, 4].map((i) => [mod(t0 + i * step, 7), mod(b0 + i * step, 7)]);
    const s = step > 0 ? `+${step}` : `${step}`;
    explanation = `En dominó los valores son cíclicos (0 a 6). Tanto la mitad superior como la inferior avanzan ${s} en cada ficha → [${tiles[4]![0]} | ${tiles[4]![1]}].`;
  } else if (pattern === 'parallel') {
    const t0 = rng.int(0, 6);
    const b0 = rng.int(0, 6);
    const dt = rng.pick([1, 2, -1, -2, 3]);
    const db = rng.pick([1, 2, -1, -2, -3].filter((v) => v !== dt));
    tiles = [0, 1, 2, 3, 4].map((i) => [mod(t0 + i * dt, 7), mod(b0 + i * db, 7)]);
    explanation = `Progresión independiente (cíclica de 0 a 6): parte superior ${dt > 0 ? `+${dt}` : dt} (${tiles.map((t) => t[0]).join(' → ')}); parte inferior ${db > 0 ? `+${db}` : db} (${tiles.map((t) => t[1]).join(' → ')}).`;
  } else if (pattern === 'zigzag') {
    // Diagonal chain: top[i+1] = bottom[i] + k, bottom[i+1] = top[i] + m
    const t0 = rng.int(0, 6);
    const b0 = rng.int(0, 6);
    const step = rng.pick([1, 2, -1]);
    tiles = [[t0, b0]];
    for (let i = 1; i < 5; i++) {
      const prev = tiles[i - 1]!;
      tiles.push([mod(prev[1] + step, 7), mod(prev[0] + step, 7)]);
    }
    const s = step > 0 ? `+${step}` : `${step}`;
    explanation = `Patrón cruzado (en aspa, cíclico de 0 a 6): cada mitad intercambia su posición (arriba ↔ abajo) y varía ${s}. Así, de [${tiles[3]![0]} | ${tiles[3]![1]}] se obtiene [${tiles[4]![0]} | ${tiles[4]![1]}].`;
  } else {
    // alt_parallel: top alternates +a, +b; bottom constant step
    const t0 = rng.int(0, 6);
    const b0 = rng.int(0, 6);
    const a = rng.pick([1, 2]);
    const b = rng.pick([-1, 3]);
    const db = rng.pick([1, -1, 2]);
    const tops = [t0, mod(t0 + a, 7), mod(t0 + a + b, 7), mod(t0 + 2 * a + b, 7), mod(t0 + 2 * a + 2 * b, 7)];
    tiles = tops.map((t, i) => [t, mod(b0 + i * db, 7)]);
    explanation = `Parte superior alterna ${a > 0 ? `+${a}` : a} y ${b > 0 ? `+${b}` : b} (${tops.join(' → ')}); parte inferior sigue ${db > 0 ? `+${db}` : db} (${tiles.map((t) => t[1]).join(' → ')}) en ciclo 0–6.`;
  }

  const ans = tiles[4]!;
  const correctVisual: OptionVisualPayload = { kind: 'domino_tile', top: ans[0], bottom: ans[1] };

  const distractorPairs: Array<[number, number]> = [
    [mod(ans[0] + 1, 7), ans[1]],
    [ans[0], mod(ans[1] + 1, 7)],
    [mod(ans[0] - 1, 7), mod(ans[1] + 1, 7)],
    [ans[1], ans[0]],
    [mod(ans[0] + 2, 7), mod(ans[1] - 1, 7)],
    [mod(ans[0] + 1, 7), mod(ans[1] + 2, 7)],
  ];

  const { options, correctOptionId } = buildVisualOptions(
    rng,
    correctVisual,
    distractorPairs.map(([top, bottom]) => ({ kind: 'domino_tile' as const, top, bottom })),
    (v) => (v.kind === 'domino_tile' ? `${v.top}:${v.bottom}` : ''),
  );

  return {
    id: `gen:series_dominos:${seed}`,
    source: 'generated',
    category: 'series',
    subcategory: 'series_dominos',
    difficulty,
    prompt: '¿Qué ficha de dominó continúa la serie?',
    visual: {
      kind: 'domino_series',
      tiles: tiles.slice(0, 4),
    },
    options,
    correctOptionId,
    explanation,
  };
}

// ============================================================================
// 5. SERIES DE FIGURAS GEOMÉTRICAS 2×2 (SVG)
// ============================================================================
function rotateGridCW(g: Grid2x2): Grid2x2 {
  return [g[2], g[0], g[3], g[1]];
}

function rotateGridCCW(g: Grid2x2): Grid2x2 {
  return [g[1], g[3], g[0], g[2]];
}

function flipGridH(g: Grid2x2): Grid2x2 {
  return [g[1], g[0], g[3], g[2]];
}

function flipGridV(g: Grid2x2): Grid2x2 {
  return [g[2], g[3], g[0], g[1]];
}

function invertGridFills(g: Grid2x2): Grid2x2 {
  return g.map((s) => ({
    shape: s.shape,
    fill: s.fill === 'solid' ? 'outline' : 'solid',
  })) as Grid2x2;
}

function gridKey(g: Grid2x2): string {
  return g.map((s) => `${s.shape[0]}${s.fill[0]}`).join('-');
}

export function generateGrid2x2Series(seed: string, difficulty: Difficulty = 2): Question {
  const rng = createRng(`series_figuras_2x2:${seed}`);

  // 4 visually distinct symbols in the 2x2 box (matching the app's crisp style)
  const symbolSets: Grid2x2[] = [
    [
      { shape: 'square', fill: 'outline' },
      { shape: 'circle', fill: 'solid' },
      { shape: 'square', fill: 'solid' },
      { shape: 'circle', fill: 'outline' },
    ],
    [
      { shape: 'triangle', fill: 'outline' },
      { shape: 'circle', fill: 'solid' },
      { shape: 'circle', fill: 'outline' },
      { shape: 'triangle', fill: 'solid' },
    ],
    [
      { shape: 'diamond', fill: 'solid' },
      { shape: 'square', fill: 'outline' },
      { shape: 'square', fill: 'solid' },
      { shape: 'diamond', fill: 'outline' },
    ],
    [
      { shape: 'circle', fill: 'solid' },
      { shape: 'triangle', fill: 'outline' },
      { shape: 'square', fill: 'outline' },
      { shape: 'diamond', fill: 'solid' },
    ],
  ];

  const base = rng.shuffle(rng.pick(symbolSets)) as Grid2x2;
  const pattern = rng.pick(
    difficulty === 1 ? ['flip_h', 'flip_v', 'rot_cw'] : ['flip_h', 'rot_cw', 'rot_ccw', 'rot_cw_invert'],
  );

  let grids: Grid2x2[] = [];
  let explanation = '';

  if (pattern === 'flip_h') {
    const g1 = flipGridH(base);
    grids = [base, g1, base, g1];
    explanation = 'Las columnas izquierda y derecha se intercambian (simetría horizontal) en cada paso alterno; la 4ª figura repite la 2ª.';
  } else if (pattern === 'flip_v') {
    const g1 = flipGridV(base);
    grids = [base, g1, base, g1];
    explanation = 'Las filas superior e inferior se intercambian (simetría vertical) en cada paso alterno; la 4ª figura repite la 2ª.';
  } else if (pattern === 'rot_cw') {
    const g1 = rotateGridCW(base);
    const g2 = rotateGridCW(g1);
    const g3 = rotateGridCW(g2);
    grids = [base, g1, g2, g3];
    explanation = 'Los cuatro símbolos giran 90° en sentido horario en cada cuadro de la serie.';
  } else if (pattern === 'rot_ccw') {
    const g1 = rotateGridCCW(base);
    const g2 = rotateGridCCW(g1);
    const g3 = rotateGridCCW(g2);
    grids = [base, g1, g2, g3];
    explanation = 'Los cuatro símbolos giran 90° en sentido antihorario en cada cuadro de la serie.';
  } else {
    const g1 = invertGridFills(rotateGridCW(base));
    const g2 = invertGridFills(rotateGridCW(g1));
    const g3 = invertGridFills(rotateGridCW(g2));
    grids = [base, g1, g2, g3];
    explanation = 'En cada paso los símbolos giran 90° en sentido horario y, además, invierten su relleno (relleno ↔ contorno).';
  }

  const answer = grids[3]!;
  const distractorGrids: Grid2x2[] = [
    base,
    rotateGridCW(answer),
    rotateGridCCW(answer),
    flipGridH(answer),
    flipGridV(answer),
    invertGridFills(answer),
    [answer[0], answer[2], answer[1], answer[3]],
  ];

  const { options, correctOptionId } = buildVisualOptions(
    rng,
    { kind: 'grid_2x2', grid: answer },
    distractorGrids.map((grid) => ({ kind: 'grid_2x2' as const, grid })),
    (v) => (v.kind === 'grid_2x2' ? gridKey(v.grid) : ''),
  );

  return {
    id: `gen:series_figuras_2x2:${seed}`,
    source: 'generated',
    category: 'series',
    subcategory: 'series_figuras_2x2',
    difficulty,
    prompt: '¿Qué opción continúa la serie?',
    visual: {
      kind: 'grid_2x2_series',
      grids: grids.slice(0, 3),
    },
    options,
    correctOptionId,
    explanation,
  };
}

// ============================================================================
// 6. MATRICES ABSTRACTAS 3×3 (RAVEN)
// ============================================================================
function matrixCellKey(c: MatrixCellSpec): string {
  return `${c.shape}:${c.fill}:${c.count}:${c.rotation}:${c.hasDot ? 1 : 0}`;
}

export function generateMatrix3x3(seed: string, difficulty: Difficulty = 2): Question {
  const rng = createRng(`series_matrices_3x3:${seed}`);
  const shapes = rng.shuffle<ShapeKind>(['circle', 'square', 'triangle']);
  const counts = rng.shuffle<1 | 2 | 3>([1, 2, 3]);
  const fills: ShapeFill[] = ['solid', 'outline'];

  const rule = rng.pick(difficulty === 1 ? ['latin_shape_count'] : ['latin_shape_count', 'row_count_col_fill', 'rotation_progression']);

  const cells: MatrixCellSpec[] = [];
  let explanation = '';

  if (rule === 'latin_shape_count') {
    const fill = rng.pick(fills);
    const shift = rng.pick([1, 2]);
    for (let r = 0; r < 3; r++) {
      for (let c = 0; c < 3; c++) {
        cells.push({
          shape: shapes[(r + c) % 3]!,
          count: counts[(r * shift + c) % 3]!,
          fill,
          rotation: 0,
        });
      }
    }
    const ans = cells[8]!;
    const shapeEs = ans.shape === 'circle' ? 'círculos' : ans.shape === 'square' ? 'cuadrados' : 'triángulos';
    explanation = `En cada fila y columna aparecen una sola vez las tres figuras y las tres cantidades (1, 2 y 3). En la casilla final faltan ${ans.count} ${shapeEs}.`;
  } else if (rule === 'row_count_col_fill') {
    const colFills: [ShapeFill, ShapeFill, ShapeFill] = rng.bool()
      ? ['outline', 'solid', 'outline']
      : ['solid', 'outline', 'solid'];
    for (let r = 0; r < 3; r++) {
      for (let c = 0; c < 3; c++) {
        cells.push({
          shape: shapes[r]!,
          count: (c + 1) as 1 | 2 | 3,
          fill: colFills[c]!,
          rotation: 0,
        });
      }
    }
    const ans = cells[8]!;
    const shapeEs = ans.shape === 'circle' ? 'círculos' : ans.shape === 'square' ? 'cuadrados' : 'triángulos';
    const fillEs = ans.fill === 'solid' ? 'rellenos' : 'de contorno';
    explanation = `Cada fila mantiene la misma figura, la cantidad aumenta 1 → 2 → 3 de izquierda a derecha y cada columna fija el relleno. La última casilla requiere 3 ${shapeEs} ${fillEs}.`;
  } else {
    // rotation_progression with directional triangle
    const rotations: Array<0 | 90 | 180 | 270> = [0, 90, 180, 270];
    const startRot = rng.int(0, 3);
    const rowFills: [ShapeFill, ShapeFill, ShapeFill] = ['solid', 'outline', 'solid'];
    for (let r = 0; r < 3; r++) {
      for (let c = 0; c < 3; c++) {
        cells.push({
          shape: 'triangle',
          count: 1,
          fill: rowFills[(r + c) % 3]!,
          rotation: rotations[(startRot + r + c) % 4]!,
          hasDot: (r + c) % 2 === 0,
        });
      }
    }
    const ans = cells[8]!;
    explanation = `El triángulo gira 90° en sentido horario en cada columna y cada fila, alternando el relleno y el punto indicador. El resultado gira a ${ans.rotation}° (${ans.fill === 'solid' ? 'relleno' : 'contorno'}).`;
  }

  const answer = cells[8]!;
  const distractors: MatrixCellSpec[] = [
    { ...answer, shape: shapes.find((s) => s !== answer.shape)! },
    { ...answer, count: (answer.count === 3 ? 2 : 3) as 1 | 2 | 3 },
    { ...answer, fill: answer.fill === 'solid' ? 'outline' : 'solid' },
    { ...answer, rotation: (((answer.rotation + 90) % 360) as 0 | 90 | 180 | 270) },
    { ...answer, shape: shapes.find((s) => s !== answer.shape)!, count: (answer.count === 1 ? 2 : 1) as 1 | 2 | 3 },
  ];

  const { options, correctOptionId } = buildVisualOptions(
    rng,
    { kind: 'matrix_cell', cell: answer },
    distractors.map((cell) => ({ kind: 'matrix_cell' as const, cell })),
    (v) => (v.kind === 'matrix_cell' ? matrixCellKey(v.cell) : ''),
  );

  return {
    id: `gen:series_matrices_3x3:${seed}`,
    source: 'generated',
    category: 'series',
    subcategory: 'series_matrices_3x3',
    difficulty,
    prompt: '¿Qué figura completa correctamente la matriz?',
    visual: {
      kind: 'matrix_3x3',
      cells: [...cells.slice(0, 8), null],
    },
    options,
    correctOptionId,
    explanation,
  };
}

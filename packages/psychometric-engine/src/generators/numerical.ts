import { createRng } from '../rng';
import type { Difficulty, Question } from '../types';
import { buildTextOptions, formatEsNumber, uniqueNumericDistractors } from './helpers';

// ============================================================================
// 1. OPERACIONES COMBINADAS CON ENTEROS Y PARÉNTESIS
// ============================================================================
export function generateCombinedOperations(seed: string, difficulty: Difficulty = 2): Question {
  const rng = createRng(`operaciones_combinadas:${seed}`);
  let expr = '';
  let answer = 0;
  let explanation = '';

  if (difficulty === 1) {
    const a = rng.int(4, 25);
    const b = rng.int(2, 9);
    const c = rng.int(2, 9);
    const d = rng.int(2, 18);
    if (rng.bool()) {
      expr = `${a} + ${b} × ${c} − ${d}`;
      answer = a + b * c - d;
      explanation = `Por jerarquía de operaciones se multiplica primero: ${b} × ${c} = ${b * c}. Después: ${a} + ${b * c} − ${d} = ${answer}.`;
    } else {
      expr = `(${a} − ${d}) × ${b} + ${c}`;
      answer = (a - d) * b + c;
      explanation = `Primero el paréntesis: (${a} − ${d}) = ${a - d}. Luego (${a - d}) × ${b} = ${(a - d) * b}, y finalmente + ${c} = ${answer}.`;
    }
  } else if (difficulty === 2) {
    // Classic screenshot pattern: (10+(-5))x(3-6+(-4/2))
    const a = rng.int(6, 18);
    const b = rng.int(2, 10);
    const c = rng.int(2, 9);
    const d = rng.int(3, 12);
    const div = rng.pick([2, 3, 4]);
    const q = rng.int(1, 5);
    const dividend = div * q;
    const left = a - b;
    const right = c - d - q;
    answer = left * right;
    expr = `(${a} + (−${b})) × (${c} − ${d} + (−${dividend} / ${div}))`;
    explanation = `Primer paréntesis: ${a} − ${b} = ${left}. Segundo paréntesis: −${dividend}/${div} = −${q}, así que ${c} − ${d} − ${q} = ${right}. Producto final: ${left} × (${right}) = ${answer}.`;
  } else {
    const div = rng.pick([2, 3, 4, 5]);
    const mult = rng.int(2, 7);
    const left = div * mult;
    const a = rng.int(4, 14);
    const b = rng.int(2, 8);
    const c = rng.int(2, 5);
    const inner = (a - b) * c;
    const targetDiv = left - inner;
    const e = rng.int(3, 15);
    const signStr = targetDiv >= 0 ? `+ ${targetDiv}` : `− ${Math.abs(targetDiv)}`;
    answer = mult - e;
    expr = `((${a} − ${b}) × ${c} ${signStr}) / ${div} − ${e}`;
    explanation = `Paréntesis interno: (${a} − ${b}) × ${c} = ${inner}. Sumamos ${targetDiv} → ${left}. Dividimos entre ${div} → ${mult}. Restamos ${e} → ${answer}.`;
  }

  const distractors = uniqueNumericDistractors(
    rng,
    answer,
    [-answer, answer + 5, answer - 5, answer + 10, answer - 10, answer + 2, answer - 2, answer + 4, answer - 4],
    true,
  );
  const { options, correctOptionId } = buildTextOptions(rng, String(answer), distractors.map(String));

  return {
    id: `gen:operaciones_combinadas:${seed}`,
    source: 'generated',
    category: 'apt_numericas',
    subcategory: 'operaciones_combinadas',
    difficulty,
    prompt: 'Realice la siguiente operación:',
    stimulusText: expr,
    options,
    correctOptionId,
    explanation,
  };
}

// ============================================================================
// 2. NÚMEROS ROMANOS
// ============================================================================
const ROMAN_MAP: Array<[number, string]> = [
  [1000, 'M'],
  [900, 'CM'],
  [500, 'D'],
  [400, 'CD'],
  [100, 'C'],
  [90, 'XC'],
  [50, 'L'],
  [40, 'XL'],
  [10, 'X'],
  [9, 'IX'],
  [5, 'V'],
  [4, 'IV'],
  [1, 'I'],
];

export function toRoman(num: number): string {
  let n = Math.max(1, Math.min(3999, Math.floor(num)));
  let out = '';
  for (const [val, sym] of ROMAN_MAP) {
    while (n >= val) {
      out += sym;
      n -= val;
    }
  }
  return out;
}

export function generateRomanNumerals(seed: string, difficulty: Difficulty = 2): Question {
  const rng = createRng(`numeros_romanos:${seed}`);
  const mode = rng.pick(difficulty === 1 ? ['add', 'to_arabic'] : ['add', 'sub', 'mul', 'to_arabic']);

  if (mode === 'to_arabic') {
    const n = difficulty === 1 ? rng.int(14, 99) : difficulty === 2 ? rng.int(105, 899) : rng.int(900, 2499);
    const roman = toRoman(n);
    const distractors = uniqueNumericDistractors(rng, n, [n + 10, n - 10, n + 2, n - 2, n + 50, n - 50, n + 4, n - 4], false);
    const { options, correctOptionId } = buildTextOptions(rng, String(n), distractors.map(String));
    return {
      id: `gen:numeros_romanos:${seed}`,
      source: 'generated',
      category: 'apt_numericas',
      subcategory: 'numeros_romanos',
      difficulty,
      prompt: '¿A qué número arábigo equivale el siguiente número romano?',
      stimulusText: roman,
      options,
      correctOptionId,
      explanation: `El número romano ${roman} equivale exactamente a ${n}.`,
    };
  }

  let a = 0;
  let b = 0;
  let res = 0;
  let op = '+';

  if (mode === 'add') {
    a = difficulty === 1 ? rng.int(6, 45) : rng.int(15, 290);
    b = difficulty === 1 ? rng.int(6, 45) : rng.int(14, 290);
    res = a + b;
    op = '+';
  } else if (mode === 'sub') {
    b = difficulty === 1 ? rng.int(6, 35) : rng.int(18, 190);
    a = b + rng.int(9, difficulty === 1 ? 50 : 250);
    res = a - b;
    op = '−';
  } else {
    a = rng.int(4, 19);
    b = rng.int(3, 9);
    res = a * b;
    op = '×';
  }

  const rA = toRoman(a);
  const rB = toRoman(b);
  const rRes = toRoman(res);
  const dNums = uniqueNumericDistractors(rng, res, [res - 4, res - 2, res - 1, res + 1, res + 2, res + 3, res + 5, res + 10], false, 1);
  const { options, correctOptionId } = buildTextOptions(rng, rRes, dNums.map(toRoman));

  return {
    id: `gen:numeros_romanos:${seed}`,
    source: 'generated',
    category: 'apt_numericas',
    subcategory: 'numeros_romanos',
    difficulty,
    prompt: 'Realice la siguiente operación de números romanos:',
    stimulusText: `${rA} ${op} ${rB}`,
    options,
    correctOptionId,
    explanation: `Convertimos a sistema decimal: ${rA} = ${a} y ${rB} = ${b}. Operamos: ${a} ${op} ${b} = ${res}, que en números romanos es ${rRes}.`,
  };
}

// ============================================================================
// 3. PORCENTAJES
// ============================================================================
export function generatePercentages(seed: string, difficulty: Difficulty = 2): Question {
  const rng = createRng(`porcentajes:${seed}`);
  const variant = rng.pick(difficulty === 1 ? ['direct', 'growth'] : ['direct', 'growth', 'discount', 'reverse']);

  if (variant === 'direct') {
    const pct = rng.pick([10, 15, 20, 25, 30, 40, 50, 60, 75, 80]);
    const step = pct % 25 === 0 ? 4 : pct % 10 === 0 ? 10 : 20;
    const base = rng.int(2, 24) * step;
    const ans = (pct * base) / 100;
    const distractors = uniqueNumericDistractors(
      rng,
      ans,
      [ans + 10, ans - 10, ans + 5, ans - 5, ans + 3, ans - 4, Math.round(ans * 1.2)],
      false,
    );
    const { options, correctOptionId } = buildTextOptions(rng, formatEsNumber(ans), distractors.map(formatEsNumber));

    return {
      id: `gen:porcentajes:${seed}`,
      source: 'generated',
      category: 'apt_numericas',
      subcategory: 'porcentajes',
      difficulty,
      prompt: 'Realice la siguiente operación:',
      stimulusText: `${pct}% de ${formatEsNumber(base)}`,
      options,
      correctOptionId,
      explanation: `Calculamos (${pct} × ${formatEsNumber(base)}) / 100 = ${formatEsNumber(ans)}.`,
    };
  }

  if (variant === 'growth') {
    const pct = rng.pick([10, 15, 20, 25, 30, 40, 50, 60, 75, 80]);
    const base = rng.pick([200, 400, 500, 800, 1000, 1200, 1600, 2000, 3000, 4000, 5000]);
    const delta = (base * pct) / 100;
    const finalVal = base + delta;
    const context = rng.pick([
      {
        noun: 'población',
        unit: 'habitantes',
        verb: 'ha pasado de tener',
        question: '¿Qué porcentaje de crecimiento ha tenido?',
      },
      {
        noun: 'producción anual de una planta',
        unit: 'unidades',
        verb: 'ha aumentado de',
        question: '¿Cuál ha sido el porcentaje de incremento?',
      },
      {
        noun: 'superficie reforestada',
        unit: 'hectáreas',
        verb: 'ha pasado de',
        question: '¿Qué porcentaje ha crecido?',
      },
    ]);

    const distractors = uniqueNumericDistractors(rng, pct, [pct + 25, pct - 25, pct + 10, pct - 10, pct + 15, pct - 20, 30, 50, 75], false, 5);
    const { options, correctOptionId } = buildTextOptions(
      rng,
      `Un ${pct}%`,
      distractors.map((d) => `Un ${d}%`),
    );

    return {
      id: `gen:porcentajes:${seed}`,
      source: 'generated',
      category: 'apt_numericas',
      subcategory: 'porcentajes',
      difficulty,
      prompt: `En un año, una ${context.noun} ${context.verb} ${formatEsNumber(base)} ${context.unit} a ${formatEsNumber(finalVal)} ${context.unit}. ${context.question}`,
      options,
      correctOptionId,
      explanation: `El aumento absoluto es de ${formatEsNumber(finalVal)} − ${formatEsNumber(base)} = ${formatEsNumber(delta)} ${context.unit}, que respecto a la base (${formatEsNumber(base)}) supone (${formatEsNumber(delta)} / ${formatEsNumber(base)}) × 100 = ${pct}%.`,
    };
  }

  if (variant === 'discount') {
    const pct = rng.pick([10, 15, 20, 25, 30, 40]);
    const price = rng.pick([60, 80, 120, 140, 160, 180, 200, 240, 320, 400]);
    const discount = (price * pct) / 100;
    const finalPrice = price - discount;
    const distractors = uniqueNumericDistractors(
      rng,
      finalPrice,
      [discount, price + discount, finalPrice + 10, finalPrice - 10, finalPrice + 6, finalPrice - 6],
      false,
    );
    const { options, correctOptionId } = buildTextOptions(
      rng,
      `${formatEsNumber(finalPrice)} €`,
      distractors.map((d) => `${formatEsNumber(d)} €`),
    );

    return {
      id: `gen:porcentajes:${seed}`,
      source: 'generated',
      category: 'apt_numericas',
      subcategory: 'porcentajes',
      difficulty,
      prompt: `Un equipo técnico cuesta ${formatEsNumber(price)} € y se aplica un descuento del ${pct}%. ¿Cuál será su precio final?`,
      options,
      correctOptionId,
      explanation: `El ${pct}% de ${formatEsNumber(price)} € son ${formatEsNumber(discount)} €. Restando el descuento: ${formatEsNumber(price)} − ${formatEsNumber(discount)} = ${formatEsNumber(finalPrice)} €.`,
    };
  }

  // reverse percentage
  const pct = rng.pick([10, 20, 25, 50]);
  const orig = rng.pick([80, 100, 120, 160, 200, 240, 300, 400]);
  const after = orig + (orig * pct) / 100;
  const distractors = uniqueNumericDistractors(
    rng,
    orig,
    [Math.round(after * (1 - pct / 100)), orig + 20, orig - 20, orig + 10, orig - 10],
    false,
  );
  const { options, correctOptionId } = buildTextOptions(
    rng,
    `${formatEsNumber(orig)} €`,
    distractors.map((d) => `${formatEsNumber(d)} €`),
  );

  return {
    id: `gen:porcentajes:${seed}`,
    source: 'generated',
    category: 'apt_numericas',
    subcategory: 'porcentajes',
    difficulty,
    prompt: `Tras una subida del ${pct}%, un suministro cuesta ${formatEsNumber(after)} €. ¿Cuál era su precio original antes de la subida?`,
    options,
    correctOptionId,
    explanation: `El precio actual representa el ${100 + pct}% del original. Dividimos: ${formatEsNumber(after)} / ${(100 + pct) / 100} = ${formatEsNumber(orig)} €.`,
  };
}

// ============================================================================
// 4. REGLAS DE TRES (DIRECTA E INVERSA)
// ============================================================================
export function generateRuleOfThree(seed: string, difficulty: Difficulty = 2): Question {
  const rng = createRng(`reglas_de_tres:${seed}`);
  const isInverse = rng.bool(0.5);

  if (!isInverse) {
    // Direct rule of three (including verbal phrasing like "4 decenas y media")
    if (rng.bool(0.45)) {
      const tens = rng.int(2, 8);
      const half = rng.bool(0.6);
      const perRoom = tens * 10 + (half ? 5 : 0);
      const rooms = rng.int(3, 6);
      const ans = perRoom * rooms;
      const phrasing = half ? `${tens} decenas y media` : `${tens} decenas`;
      const distractors = uniqueNumericDistractors(rng, ans, [ans + 15, ans - 15, ans + 27, ans + 30, ans - 10, ans + 45], false);
      const { options, correctOptionId } = buildTextOptions(
        rng,
        `${ans} personas`,
        distractors.map((d) => `${d} personas`),
      );

      return {
        id: `gen:reglas_de_tres:${seed}`,
        source: 'generated',
        category: 'apt_numericas',
        subcategory: 'reglas_de_tres',
        difficulty,
        prompt: `Un local tiene un aforo de ${phrasing} de personas. ¿Cuántas personas cabrán en ${rooms} locales con el mismo aforo cada uno?`,
        options,
        correctOptionId,
        explanation: `Regla de tres directa: ${phrasing} equivalen a ${perRoom} personas por local. En ${rooms} locales: ${perRoom} × ${rooms} = ${ans} personas.`,
      };
    }

    const x1 = rng.int(3, 9);
    const unitRate = rng.int(4, 18);
    const y1 = x1 * unitRate;
    const x2 = rng.int(x1 + 2, x1 + 10);
    const ans = x2 * unitRate;
    const scenario = rng.pick([
      {
        prompt: `Una cuadrilla planta ${y1} árboles en ${x1} horas manteniendo un ritmo constante. ¿Cuántos árboles plantará en ${x2} horas?`,
        unit: 'árboles',
      },
      {
        prompt: `Un vehículo consume ${y1} litros de combustible para recorrer ${x1 * 10} km. ¿Cuántos litros necesitará para recorrer ${x2 * 10} km al mismo ritmo?`,
        unit: 'litros',
      },
      {
        prompt: `Si ${x1} cajas iguales de material pesan ${y1} kg en total, ¿cuánto pesarán ${x2} cajas idénticas?`,
        unit: 'kg',
      },
    ]);

    const distractors = uniqueNumericDistractors(rng, ans, [ans + unitRate, ans - unitRate, ans + 12, ans - 8, ans + 6], false);
    const { options, correctOptionId } = buildTextOptions(
      rng,
      `${ans} ${scenario.unit}`,
      distractors.map((d) => `${d} ${scenario.unit}`),
    );

    return {
      id: `gen:reglas_de_tres:${seed}`,
      source: 'generated',
      category: 'apt_numericas',
      subcategory: 'reglas_de_tres',
      difficulty,
      prompt: scenario.prompt,
      options,
      correctOptionId,
      explanation: `Regla de tres directa: cada unidad equivale a ${y1} / ${x1} = ${unitRate} ${scenario.unit}. Multiplicamos ${unitRate} × ${x2} = ${ans} ${scenario.unit}.`,
    };
  }

  // Inverse rule of three (exact divisibility guaranteed)
  const workers1 = rng.int(4, 14);
  const mult = rng.pick([2, 3, 4]);
  const days2 = rng.int(2, 8);
  const days1 = days2 * mult;
  const ans = workers1 * mult;

  const scenario = rng.pick([
    {
      prompt: `${workers1} personas realizan un trabajo en ${days1} días. ¿Cuántas personas harán falta para realizar el mismo trabajo en ${days2} días?`,
      unit: 'personas',
    },
    {
      prompt: `${workers1} bombas de agua tardan ${days1} horas en vaciar un depósito. ¿Cuántas bombas iguales se necesitan para vaciarlo en ${days2} horas?`,
      unit: 'bombas',
    },
    {
      prompt: `${workers1} operarios completan un mantenimiento en ${days1} jornadas. ¿Cuántos operarios se precisan para terminarlo en ${days2} jornadas?`,
      unit: 'operarios',
    },
  ]);

  const distractors = uniqueNumericDistractors(rng, ans, [ans + 3, ans + 6, ans - 3, ans - 7, Math.max(1, Math.round(workers1 / mult))], false);
  const { options, correctOptionId } = buildTextOptions(
    rng,
    `${ans} ${scenario.unit}`,
    distractors.map((d) => `${d} ${scenario.unit}`),
  );

  return {
    id: `gen:reglas_de_tres:${seed}`,
    source: 'generated',
    category: 'apt_numericas',
    subcategory: 'reglas_de_tres',
    difficulty,
    prompt: scenario.prompt,
    options,
    correctOptionId,
    explanation: `Regla de tres inversa (a menos tiempo, más recursos): (${workers1} × ${days1}) / ${days2} = ${workers1 * days1} / ${days2} = ${ans} ${scenario.unit}.`,
  };
}

// ============================================================================
// 5. DEDUCCIÓN DE OPERADORES ARITMÉTICOS
// ============================================================================
type ArithOp = '+' | '-' | 'x' | '/';
const OPS: readonly ArithOp[] = ['+', '-', 'x', '/'];

function evalOp(a: number, op: ArithOp, b: number): number | null {
  switch (op) {
    case '+':
      return a + b;
    case '-':
      return a - b;
    case 'x':
      return a * b;
    case '/':
      if (b === 0 || a % b !== 0) return null;
      return a / b;
  }
}

export function generateHiddenOperators(seed: string, difficulty: Difficulty = 2): Question {
  const rng = createRng(`operadores_ocultos:${seed}`);

  // Retry until we find a triple with a STRICTLY UNIQUE valid operator pair across all 16 pairs!
  for (let attempt = 0; attempt < 200; attempt++) {
    const rightParen = rng.bool(0.6);
    const a = rng.int(4, 36);
    const b = rng.int(2, 12);
    const c = rng.int(2, 10);
    const op1 = rng.pick(OPS);
    const op2 = rng.pick(OPS);

    const compute = (o1: ArithOp, o2: ArithOp): number | null => {
      if (rightParen) {
        const inner = evalOp(b, o2, c);
        if (inner === null) return null;
        return evalOp(a, o1, inner);
      } else {
        const inner = evalOp(a, o1, b);
        if (inner === null) return null;
        return evalOp(inner, o2, c);
      }
    };

    const target = compute(op1, op2);
    if (target === null || target < -20 || target > 150) continue;

    // Ensure unique solution across all 16 pairs
    let solutions = 0;
    for (const o1 of OPS) {
      for (const o2 of OPS) {
        if (compute(o1, o2) === target) solutions++;
      }
    }
    if (solutions !== 1) continue;

    const correctPair = `${op1}, ${op2}`;
    const allOtherPairs: string[] = [];
    for (const o1 of OPS) {
      for (const o2 of OPS) {
        const p = `${o1}, ${o2}`;
        if (p !== correctPair) allOtherPairs.push(p);
      }
    }

    const expr = rightParen ? `${a} ? ( ${b} ? ${c} ) = ${target}` : `( ${a} ? ${b} ) ? ${c} = ${target}`;
    const { options, correctOptionId } = buildTextOptions(rng, correctPair, rng.sample(allOtherPairs, 3));

    const filled = rightParen ? `${a} ${op1} (${b} ${op2} ${c}) = ${target}` : `(${a} ${op1} ${b}) ${op2} ${c} = ${target}`;

    return {
      id: `gen:operadores_ocultos:${seed}`,
      source: 'generated',
      category: 'apt_numericas',
      subcategory: 'operadores_ocultos',
      difficulty,
      prompt: 'Encuentre los operadores para que la operación sea correcta:',
      stimulusText: expr,
      options,
      correctOptionId,
      explanation: `Al sustituir por «${correctPair}» se cumple la igualdad: ${filled}.`,
    };
  }

  // Deterministic fallback (screenshot Q29)
  const { options, correctOptionId } = buildTextOptions(rng, '/, +', ['x, -', '/, -', 'x, +']);
  return {
    id: `gen:operadores_ocultos:${seed}`,
    source: 'generated',
    category: 'apt_numericas',
    subcategory: 'operadores_ocultos',
    difficulty,
    prompt: 'Encuentre los operadores para que la operación sea correcta:',
    stimulusText: '20 ? ( 2 ? 2 ) = 5',
    options,
    correctOptionId,
    explanation: 'Al sustituir por «/, +» obtenemos 20 / (2 + 2) = 20 / 4 = 5.',
  };
}

// ============================================================================
// 6. UNIDADES DE TIEMPO Y MEDIDA
// ============================================================================
interface UnitConversionItem {
  prompt: string;
  correct: string;
  distractors: [string, string, string];
  explanation: string;
}

const UNIT_CONVERSIONS: UnitConversionItem[] = [
  {
    prompt: '¿Cuántos metros son 1 pulgada?',
    correct: '0,0254 m',
    distractors: ['2,54 m', '0,01 m', '0,254 m'],
    explanation: '1 pulgada equivale exactamente a 2,54 cm, es decir, 0,0254 metros.',
  },
  {
    prompt: '¿Cuántos metros cuadrados tiene 1 hectárea?',
    correct: '10.000 m²',
    distractors: ['1.000 m²', '100.000 m²', '100 m²'],
    explanation: '1 hectárea equivale a 1 hectómetro cuadrado (100 m × 100 m = 10.000 m²).',
  },
  {
    prompt: '¿Cuántos litros equivalen a 2,5 metros cúbicos (m³)?',
    correct: '2.500 litros',
    distractors: ['250 litros', '25.000 litros', '25 litros'],
    explanation: '1 m³ equivale a 1.000 litros; por tanto, 2,5 m³ son 2.500 litros.',
  },
  {
    prompt: '¿A cuántos metros por segundo (m/s) equivale una velocidad de 72 km/h?',
    correct: '20 m/s',
    distractors: ['25 m/s', '18 m/s', '15 m/s'],
    explanation: 'Para pasar de km/h a m/s se divide entre 3,6: 72 / 3,6 = 20 m/s.',
  },
  {
    prompt: '¿A cuántos metros por segundo (m/s) equivale una velocidad de 108 km/h?',
    correct: '30 m/s',
    distractors: ['28 m/s', '36 m/s', '25 m/s'],
    explanation: 'Dividimos entre 3,6: 108 / 3,6 = 30 m/s.',
  },
  {
    prompt: '¿Cuántas hectáreas equivalen a 3,5 kilómetros cuadrados (km²)?',
    correct: '350 hectáreas',
    distractors: ['35 hectáreas', '3.500 hectáreas', '35.000 hectáreas'],
    explanation: '1 km² son 100 hectáreas; por tanto, 3,5 × 100 = 350 hectáreas.',
  },
  {
    prompt: '¿Cuántos centímetros son 1 pie (sistema anglosajón aproximado)?',
    correct: '30,48 cm',
    distractors: ['25,4 cm', '33,3 cm', '12,5 cm'],
    explanation: '1 pie equivale a 12 pulgadas: 12 × 2,54 cm = 30,48 cm.',
  },
  {
    prompt: '¿Cuántos gramos hay en 3,45 kilogramos?',
    correct: '3.450 g',
    distractors: ['345 g', '34.500 g', '3.045 g'],
    explanation: 'Multiplicamos por 1.000: 3,45 × 1.000 = 3.450 gramos.',
  },
  {
    prompt: '¿Cuántos mililitros son 1,75 litros?',
    correct: '1.750 ml',
    distractors: ['175 ml', '17.500 ml', '1.075 ml'],
    explanation: '1 litro = 1.000 ml; por tanto, 1,75 × 1.000 = 1.750 ml.',
  },
  {
    prompt: '¿Cuántos minutos hay en 2 días completos?',
    correct: '2.880 minutos',
    distractors: ['1.440 minutos', '2.400 minutos', '3.600 minutos'],
    explanation: '1 día tiene 24 × 60 = 1.440 minutos; 2 días son 2.880 minutos.',
  },
  {
    prompt: '¿Cuántos segundos hay en 2 horas y media?',
    correct: '9.000 segundos',
    distractors: ['7.200 segundos', '8.400 segundos', '10.800 segundos'],
    explanation: '1 hora = 3.600 s; 2,5 horas = 2,5 × 3.600 = 9.000 segundos.',
  },
  {
    prompt: '¿Cuántos kilogramos equivalen a 4,2 toneladas?',
    correct: '4.200 kg',
    distractors: ['420 kg', '42.000 kg', '4.020 kg'],
    explanation: '1 tonelada equivale a 1.000 kg; por tanto, 4,2 toneladas son 4.200 kg.',
  },
];

function formatDaysHours(totalHours: number): string {
  const days = Math.floor(totalHours / 24);
  const hours = totalHours % 24;
  const dStr = `${days} ${days === 1 ? 'día' : 'días'}`;
  if (hours === 0) return dStr;
  const hStr = `${hours} ${hours === 1 ? 'hora' : 'horas'}`;
  return `${dStr} y ${hStr}`;
}

export function generateUnitsAndTime(seed: string, difficulty: Difficulty = 2): Question {
  const rng = createRng(`unidades_tiempo:${seed}`);

  if (rng.bool(0.55)) {
    // Days + hours or hours + minutes addition (exact screenshot Q6 style!)
    if (rng.bool(0.55)) {
      const d1 = rng.int(1, 5);
      const h1 = rng.pick([6, 8, 12, 14, 16, 18, 20]);
      const d2 = rng.int(1, 5);
      const h2 = rng.pick([6, 8, 10, 12, 14, 16, 18]);
      const totalHours = (d1 + d2) * 24 + h1 + h2;
      const ans = formatDaysHours(totalHours);
      const distractors = [
        formatDaysHours(totalHours - 1),
        formatDaysHours(totalHours + 6),
        formatDaysHours(totalHours - 12),
        `${d1 + d2} días y ${h1 + h2} horas`,
      ];
      const { options, correctOptionId } = buildTextOptions(rng, ans, distractors);

      return {
        id: `gen:unidades_tiempo:${seed}`,
        source: 'generated',
        category: 'apt_numericas',
        subcategory: 'unidades_tiempo',
        difficulty,
        prompt: `¿Cuál es el resultado de sumar ${formatDaysHours(d1 * 24 + h1)} y ${formatDaysHours(d2 * 24 + h2)}?`,
        options,
        correctOptionId,
        explanation: `Sumamos días (${d1} + ${d2} = ${d1 + d2}) y horas (${h1} + ${h2} = ${h1 + h2} h). Como cada 24 horas forman 1 día adicional, el total es ${ans}.`,
      };
    }

    const h1 = rng.int(1, 6);
    const m1 = rng.pick([20, 25, 35, 40, 45, 50]);
    const h2 = rng.int(1, 5);
    const m2 = rng.pick([25, 30, 35, 40, 45, 50]);
    const totalMin = (h1 + h2) * 60 + m1 + m2;
    const fmtHM = (mins: number) => {
      const hh = Math.floor(mins / 60);
      const mm = mins % 60;
      return mm === 0 ? `${hh} horas` : `${hh} horas y ${mm} minutos`;
    };
    const ans = fmtHM(totalMin);
    const { options, correctOptionId } = buildTextOptions(rng, ans, [
      fmtHM(totalMin - 10),
      fmtHM(totalMin + 15),
      fmtHM(totalMin - 60),
      fmtHM(totalMin + 60),
    ]);

    return {
      id: `gen:unidades_tiempo:${seed}`,
      source: 'generated',
      category: 'apt_numericas',
      subcategory: 'unidades_tiempo',
      difficulty,
      prompt: `¿Cuál es el resultado de sumar ${h1} horas y ${m1} minutos más ${h2} horas y ${m2} minutos?`,
      options,
      correctOptionId,
      explanation: `Sumamos horas (${h1 + h2} h) y minutos (${m1 + m2} min = 1 h y ${(m1 + m2) % 60} min). Resultado final: ${ans}.`,
    };
  }

  const item = rng.pick(UNIT_CONVERSIONS);
  const { options, correctOptionId } = buildTextOptions(rng, item.correct, item.distractors);
  return {
    id: `gen:unidades_tiempo:${seed}`,
    source: 'generated',
    category: 'apt_numericas',
    subcategory: 'unidades_tiempo',
    difficulty,
    prompt: item.prompt,
    options,
    correctOptionId,
    explanation: item.explanation,
  };
}

// ============================================================================
// 7. GEOMETRÍA BÁSICA
// ============================================================================
export function generateGeometry(seed: string, difficulty: Difficulty = 2): Question {
  const rng = createRng(`geometria:${seed}`);
  const variant = rng.pick(['eq_tri_perim', 'rect_area', 'rect_perim', 'tri_area', 'square_area', 'circle_area', 'cube_vol']);

  if (variant === 'eq_tri_perim') {
    const side = rng.int(4, 24);
    const ans = side * 3;
    const distractors = uniqueNumericDistractors(rng, ans, [side * 2, side * 4, ans + 2, ans - 2, ans + 6], false);
    const { options, correctOptionId } = buildTextOptions(
      rng,
      `${ans} centímetros`,
      distractors.map((d) => `${d} centímetros`),
    );
    return {
      id: `gen:geometria:${seed}`,
      source: 'generated',
      category: 'apt_numericas',
      subcategory: 'geometria',
      difficulty,
      prompt: `¿Cuánto mide el perímetro de un triángulo equilátero cuyos lados miden ${side} centímetros?`,
      options,
      correctOptionId,
      explanation: `Un triángulo equilátero tiene 3 lados iguales: ${side} × 3 = ${ans} centímetros.`,
    };
  }

  if (variant === 'rect_area') {
    const w = rng.int(5, 22);
    const h = rng.int(4, 16);
    const ans = w * h;
    const distractors = uniqueNumericDistractors(rng, ans, [2 * (w + h), ans + w, ans - h, ans + 10], false);
    const { options, correctOptionId } = buildTextOptions(
      rng,
      `${ans} m²`,
      distractors.map((d) => `${d} m²`),
    );
    return {
      id: `gen:geometria:${seed}`,
      source: 'generated',
      category: 'apt_numericas',
      subcategory: 'geometria',
      difficulty,
      prompt: `¿Cuál es el área de una parcela rectangular de ${w} metros de base y ${h} metros de altura?`,
      options,
      correctOptionId,
      explanation: `El área del rectángulo es base × altura: ${w} × ${h} = ${ans} m².`,
    };
  }

  if (variant === 'rect_perim') {
    const w = rng.int(6, 25);
    const h = rng.int(4, 18);
    const ans = 2 * (w + h);
    const distractors = uniqueNumericDistractors(rng, ans, [w + h, w * h, ans + 4, ans - 4, ans + 8], false);
    const { options, correctOptionId } = buildTextOptions(
      rng,
      `${ans} metros`,
      distractors.map((d) => `${d} metros`),
    );
    return {
      id: `gen:geometria:${seed}`,
      source: 'generated',
      category: 'apt_numericas',
      subcategory: 'geometria',
      difficulty,
      prompt: `¿Cuántos metros de valla se necesitan para rodear un recinto rectangular de ${w} m de largo por ${h} m de ancho?`,
      options,
      correctOptionId,
      explanation: `El perímetro de un rectángulo es 2 × (largo + ancho) = 2 × (${w} + ${h}) = ${ans} metros.`,
    };
  }

  if (variant === 'tri_area') {
    const b = rng.int(3, 14) * 2;
    const h = rng.int(4, 15);
    const ans = (b * h) / 2;
    const distractors = uniqueNumericDistractors(rng, ans, [b * h, b + h, ans + b / 2, ans + 6, ans - 4], false);
    const { options, correctOptionId } = buildTextOptions(
      rng,
      `${ans} cm²`,
      distractors.map((d) => `${d} cm²`),
    );
    return {
      id: `gen:geometria:${seed}`,
      source: 'generated',
      category: 'apt_numericas',
      subcategory: 'geometria',
      difficulty,
      prompt: `¿Cuál es el área de un triángulo de ${b} cm de base y ${h} cm de altura?`,
      options,
      correctOptionId,
      explanation: `Área del triángulo = (base × altura) / 2 = (${b} × ${h}) / 2 = ${ans} cm².`,
    };
  }

  if (variant === 'square_area') {
    const side = rng.int(4, 15);
    const perim = side * 4;
    const ans = side * side;
    const distractors = uniqueNumericDistractors(rng, ans, [perim, side * 2, (side + 1) ** 2, (side - 1) ** 2], false);
    const { options, correctOptionId } = buildTextOptions(
      rng,
      `${ans} cm²`,
      distractors.map((d) => `${d} cm²`),
    );
    return {
      id: `gen:geometria:${seed}`,
      source: 'generated',
      category: 'apt_numericas',
      subcategory: 'geometria',
      difficulty,
      prompt: `El perímetro de un cuadrado es de ${perim} cm. ¿Cuál es su área?`,
      options,
      correctOptionId,
      explanation: `Cada lado mide ${perim} / 4 = ${side} cm. Por tanto, su área es ${side}² = ${ans} cm².`,
    };
  }

  if (variant === 'circle_area') {
    const r = rng.pick([2, 3, 4, 5, 6, 10]);
    const ans = Number((3.14 * r * r).toFixed(2));
    const d1 = Number((2 * 3.14 * r).toFixed(2));
    const d2 = Number((3.14 * r).toFixed(2));
    const d3 = Number((3.14 * (r + 1) * (r + 1)).toFixed(2));
    const d4 = Number((ans + 6.28).toFixed(2));
    const { options, correctOptionId } = buildTextOptions(
      rng,
      `${formatEsNumber(ans)} cm²`,
      [d1, d2, d3, d4].filter((v) => v !== ans).map((d) => `${formatEsNumber(d)} cm²`),
    );
    return {
      id: `gen:geometria:${seed}`,
      source: 'generated',
      category: 'apt_numericas',
      subcategory: 'geometria',
      difficulty,
      prompt: `Calcule el área aproximada de un círculo de ${r} cm de radio (tome π = 3,14):`,
      options,
      correctOptionId,
      explanation: `Fórmula del área del círculo: A = π × r² = 3,14 × ${r}² = 3,14 × ${r * r} = ${formatEsNumber(ans)} cm².`,
    };
  }

  // cube volume
  const edge = rng.int(3, 9);
  const ans = edge ** 3;
  const distractors = uniqueNumericDistractors(rng, ans, [6 * edge * edge, edge * edge, edge * 12, ans + edge * edge], false);
  const { options, correctOptionId } = buildTextOptions(
    rng,
    `${ans} cm³`,
    distractors.map((d) => `${d} cm³`),
  );
  return {
    id: `gen:geometria:${seed}`,
    source: 'generated',
    category: 'apt_numericas',
    subcategory: 'geometria',
    difficulty,
    prompt: `¿Cuál es el volumen de un cubo cuya arista mide ${edge} cm?`,
    options,
    correctOptionId,
    explanation: `Volumen del cubo = arista³ = ${edge} × ${edge} × ${edge} = ${ans} cm³.`,
  };
}

// ============================================================================
// 8. COMBINATORIA Y PROBLEMAS APLICADOS
// ============================================================================
function factorial(n: number): number {
  let r = 1;
  for (let i = 2; i <= n; i++) r *= i;
  return r;
}

export function generateCombinatoricsAndProblems(seed: string, difficulty: Difficulty = 2): Question {
  const rng = createRng(`combinatoria_problemas:${seed}`);
  const variant = rng.pick(['permutations', 'speed_time', 'proportional_split', 'ages']);

  if (variant === 'permutations') {
    const n = rng.pick([4, 5, 6, 7]);
    const ans = factorial(n);
    const context = rng.pick([
      `En un parking hay ${n} plazas libres. ¿De cuántas formas diferentes pueden aparcar ${n} coches?`,
      `¿De cuántas maneras distintas pueden ordenarse ${n} expedientes diferentes en una estantería?`,
      `¿De cuántas formas distintas pueden colocarse en fila ${n} personas?`,
    ]);
    const distractorCandidates = [factorial(n - 1), factorial(Math.min(8, n + 1)), n * n, n * (n - 1), ans / 2, ans + factorial(n - 1)];
    const distractors = uniqueNumericDistractors(rng, ans, distractorCandidates, false);
    const { options, correctOptionId } = buildTextOptions(rng, formatEsNumber(ans), distractors.map(formatEsNumber));

    return {
      id: `gen:combinatoria_problemas:${seed}`,
      source: 'generated',
      category: 'apt_numericas',
      subcategory: 'combinatoria_problemas',
      difficulty,
      prompt: context,
      options,
      correctOptionId,
      explanation: `Se trata de permutaciones sin repetición de ${n} elementos: P(${n}) = ${n}! = ${Array.from({ length: n }, (_, i) => n - i).join(' × ')} = ${formatEsNumber(ans)}.`,
    };
  }

  if (variant === 'speed_time') {
    const speed = rng.pick([60, 80, 90, 100, 120]);
    const halfHours = rng.pick([3, 5, 7]); // 1.5, 2.5, 3.5 hours
    const hours = halfHours / 2;
    const ans = speed * hours;
    const label = `${Math.floor(hours)} ${Math.floor(hours) === 1 ? 'hora' : 'horas'} y media`;
    const distractors = uniqueNumericDistractors(rng, ans, [ans + speed / 2, ans - speed / 2, ans + 30, ans - 20], false);
    const { options, correctOptionId } = buildTextOptions(
      rng,
      `${ans} km`,
      distractors.map((d) => `${d} km`),
    );

    return {
      id: `gen:combinatoria_problemas:${seed}`,
      source: 'generated',
      category: 'apt_numericas',
      subcategory: 'combinatoria_problemas',
      difficulty,
      prompt: `Un vehículo de servicio circula a una velocidad constante de ${speed} km/h durante ${label}. ¿Qué distancia recorre?`,
      options,
      correctOptionId,
      explanation: `Distancia = velocidad × tiempo = ${speed} × ${formatEsNumber(hours)} = ${ans} km.`,
    };
  }

  if (variant === 'proportional_split') {
    const mult = rng.pick([2, 3, 4]);
    const multWord = mult === 2 ? 'el doble' : mult === 3 ? 'el triple' : 'el cuádruple';
    const small = rng.int(12, 48);
    const big = small * mult;
    const total = small + big;
    const askBig = rng.bool();
    const ans = askBig ? big : small;
    const distractors = uniqueNumericDistractors(rng, ans, [askBig ? small : big, Math.round(total / 2), ans + 6, ans - 6], false);
    const { options, correctOptionId } = buildTextOptions(
      rng,
      `${ans} €`,
      distractors.map((d) => `${d} €`),
    );

    return {
      id: `gen:combinatoria_problemas:${seed}`,
      source: 'generated',
      category: 'apt_numericas',
      subcategory: 'combinatoria_problemas',
      difficulty,
      prompt: `Entre Laura y Carlos tienen ${total} €. Si Laura tiene ${multWord} de dinero que Carlos, ¿cuánto dinero tiene ${askBig ? 'Laura' : 'Carlos'}?`,
      options,
      correctOptionId,
      explanation: `Si Carlos tiene x, Laura tiene ${mult}x. Entonces x + ${mult}x = ${total} → ${mult + 1}x = ${total} → x = ${small} €. Por tanto, Carlos tiene ${small} € y Laura ${big} €.`,
    };
  }

  // Ages problem
  const sonNow = rng.int(8, 18);
  const diff = rng.int(22, 34);
  const fatherNow = sonNow + diff;
  const years = rng.int(4, 12);
  const ans = fatherNow + sonNow + 2 * years;
  const distractors = uniqueNumericDistractors(rng, ans, [fatherNow + sonNow + years, fatherNow + sonNow, ans + 4, ans - 4], false);
  const { options, correctOptionId } = buildTextOptions(
    rng,
    `${ans} años`,
    distractors.map((d) => `${d} años`),
  );

  return {
    id: `gen:combinatoria_problemas:${seed}`,
    source: 'generated',
    category: 'apt_numericas',
    subcategory: 'combinatoria_problemas',
    difficulty,
    prompt: `Actualmente un padre tiene ${fatherNow} años y su hijo ${sonNow} años. ¿Cuánto sumarán sus edades dentro de ${years} años?`,
    options,
    correctOptionId,
    explanation: `Dentro de ${years} años ambos habrán cumplido ${years} años más: (${fatherNow} + ${years}) + (${sonNow} + ${years}) = ${fatherNow + years} + ${sonNow + years} = ${ans} años.`,
  };
}

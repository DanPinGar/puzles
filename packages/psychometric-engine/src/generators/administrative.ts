import { createRng } from '../rng';
import type { Difficulty, Question } from '../types';
import { buildTextOptions, uniqueNumericDistractors } from './helpers';

// 28 tightly-clustered Spanish word families (same prefix -> high discrimination like the real app!)
const WORD_CLUSTERS: readonly (readonly string[])[] = [
  ['ábaco', 'abadejo', 'abajo', 'abalorio', 'abanicar', 'abarcar', 'abastecer', 'abatido'],
  ['burbuja', 'burdo', 'bureta', 'burgo', 'burgués', 'burla', 'burlador', 'burocracia'],
  ['duodécimo', 'duodeno', 'duplicar', 'duque', 'duradero', 'duramadre', 'durante', 'dureza'],
  ['obedecer', 'obelisco', 'objeto', 'oblicuo', 'obligar', 'obstinado', 'obstructor', 'obtener', 'obturar', 'obtuso'],
  ['vacante', 'vacilar', 'vagar', 'valiente', 'vano', 'vapor', 'vaporización', 'vaqueriza'],
  ['caballo', 'cabaña', 'cabecera', 'cabello', 'cabina', 'cabra', 'cacao', 'cacique'],
  ['calabozo', 'calamar', 'calcular', 'caldera', 'calendario', 'calibre', 'calidad', 'calma'],
  ['caminar', 'camino', 'camisa', 'campana', 'campeón', 'campo', 'canal', 'canario'],
  ['caracol', 'carácter', 'carbón', 'cárcel', 'cardenal', 'carencia', 'cargar', 'cariño'],
  ['comarca', 'combate', 'combinar', 'comedia', 'comenzar', 'comercio', 'cometa', 'comisión'],
  ['concebir', 'conceder', 'concepto', 'conciencia', 'concilio', 'concluir', 'concordia', 'concreto'],
  ['coraje', 'coral', 'coraza', 'corazón', 'corbata', 'cordel', 'cordillera', 'corona'],
  ['desafío', 'desagüe', 'desalojar', 'desamparo', 'desánimo', 'desarrollo', 'desastre', 'desayuno'],
  ['escalera', 'escalón', 'escama', 'escándalo', 'escapar', 'escarabajo', 'escaso', 'escena'],
  ['espacio', 'espada', 'espalda', 'espanto', 'especial', 'especie', 'espejo', 'esperanza'],
  ['establo', 'estación', 'estadio', 'estado', 'estafa', 'estallar', 'estampa', 'estanque'],
  ['formación', 'formal', 'formato', 'fórmula', 'fornido', 'foro', 'fortaleza', 'fortuna'],
  ['impulso', 'inacción', 'incendio', 'incentivo', 'incidencia', 'incierto', 'incluir', 'incógnita'],
  ['maderero', 'madrugada', 'madurez', 'maestro', 'magia', 'magnitud', 'maleta', 'malicia'],
  ['manantial', 'mancha', 'mandato', 'manejar', 'manga', 'manifiesto', 'maniobra', 'mansión'],
  ['maravilla', 'marca', 'marcha', 'marea', 'marfil', 'margen', 'marina', 'mariposa'],
  ['palacio', 'paladar', 'palanca', 'paleta', 'pálido', 'palma', 'paloma', 'palpitar'],
  ['parada', 'paradoja', 'paraíso', 'paralelo', 'páramo', 'parapeto', 'parcela', 'parcial'],
  ['percepción', 'percha', 'percibir', 'perder', 'perdón', 'peregrino', 'pereza', 'perfecto'],
  ['precaución', 'preceder', 'precio', 'preciso', 'predecir', 'prefacio', 'preferir', 'preguntar'],
  ['probable', 'probar', 'problema', 'proceder', 'proceso', 'proclamar', 'procurar', 'producir'],
  ['rebelde', 'rebote', 'recabar', 'recado', 'recaudar', 'recelo', 'recepción', 'receta'],
  ['tercero', 'terco', 'térmico', 'terminal', 'término', 'ternura', 'terraza', 'terreno'],
];

const esCollator = new Intl.Collator('es', { sensitivity: 'base' });

function compareEs(a: string, b: string): number {
  return esCollator.compare(a, b);
}

// ============================================================================
// 1. ORDEN ALFABÉTICO (3 FORMATOS EXACTOS DE LA APP)
// ============================================================================
export function generateAlphabeticalOrder(seed: string, difficulty: Difficulty = 2): Question {
  const rng = createRng(`orden_alfabetico:${seed}`);
  const cluster = rng.pick(WORD_CLUSTERS);
  const format = rng.pick(difficulty === 1 ? ['first_word', 'last_word'] : ['first_word', 'sorted_series', 'indexed_order']);

  if (format === 'first_word' || format === 'last_word') {
    const words = rng.sample(cluster, 4);
    const sorted = [...words].sort(compareEs);
    const target = format === 'first_word' ? sorted[0]! : sorted[sorted.length - 1]!;
    const distractors = words.filter((w) => w !== target);
    const { options, correctOptionId } = buildTextOptions(rng, target, distractors);

    return {
      id: `gen:orden_alfabetico:${seed}`,
      source: 'generated',
      category: 'apt_administrativas',
      subcategory: 'orden_alfabetico',
      difficulty,
      prompt:
        format === 'first_word'
          ? '¿Cuál de las siguientes palabras iría en primer lugar en el diccionario?'
          : '¿Cuál de las siguientes palabras iría en último lugar en el diccionario?',
      options,
      correctOptionId,
      explanation: `El orden alfabético correcto de las cuatro palabras es: ${sorted.join(', ')}. Por tanto, la que va en ${format === 'first_word' ? 'primer' : 'último'} lugar es «${target}».`,
    };
  }

  if (format === 'sorted_series') {
    const words = rng.sample(cluster, 5);
    const sorted = [...words].sort(compareEs);
    const correctStr = sorted.join(', ');

    const wrongSeries: string[] = [];
    const seen = new Set<string>([correctStr]);
    for (let attempt = 0; attempt < 40 && wrongSeries.length < 3; attempt++) {
      // Subtle adjacent swap makes realistic distractors!
      const copy = [...sorted];
      const idx = rng.int(0, copy.length - 2);
      const tmp = copy[idx]!;
      copy[idx] = copy[idx + 1]!;
      copy[idx + 1] = tmp;
      if (rng.bool(0.35)) {
        const idx2 = rng.int(0, copy.length - 2);
        const t2 = copy[idx2]!;
        copy[idx2] = copy[idx2 + 1]!;
        copy[idx2 + 1] = t2;
      }
      const s = copy.join(', ');
      if (!seen.has(s)) {
        seen.add(s);
        wrongSeries.push(s);
      }
    }

    const { options, correctOptionId } = buildTextOptions(rng, correctStr, wrongSeries);
    return {
      id: `gen:orden_alfabetico:${seed}`,
      source: 'generated',
      category: 'apt_administrativas',
      subcategory: 'orden_alfabetico',
      difficulty,
      prompt: '¿Cuál de las siguientes series de palabras está ordenada alfabéticamente?',
      options,
      correctOptionId,
      explanation: `Comparando letra por letra, la única secuencia correctamente ordenada es: ${correctStr}.`,
    };
  }

  // Indexed order: 1=..., 2=..., 3=..., 4=..., 5=...
  const picked = rng.sample(cluster, 5);
  const numbered = picked.map((word, idx) => ({ num: idx + 1, word }));
  const sortedNums = [...numbered].sort((a, b) => compareEs(a.word, b.word));
  const correctOrder = sortedNums.map((x) => x.num).join(', ');

  const wrongOrders: string[] = [];
  const seen = new Set<string>([correctOrder]);
  for (let attempt = 0; attempt < 40 && wrongOrders.length < 3; attempt++) {
    const copy = sortedNums.map((x) => x.num);
    const idx = rng.int(0, copy.length - 2);
    const tmp = copy[idx]!;
    copy[idx] = copy[idx + 1]!;
    copy[idx + 1] = tmp;
    const s = copy.join(', ');
    if (!seen.has(s)) {
      seen.add(s);
      wrongOrders.push(s);
    }
  }

  const stimulus = numbered.map((x) => `${x.num}=${x.word}`).join('   ');
  const { options, correctOptionId } = buildTextOptions(rng, correctOrder, wrongOrders);

  return {
    id: `gen:orden_alfabetico:${seed}`,
    source: 'generated',
    category: 'apt_administrativas',
    subcategory: 'orden_alfabetico',
    difficulty,
    prompt: '¿En qué opción están las palabras ordenadas alfabéticamente?',
    stimulusText: stimulus,
    options,
    correctOptionId,
    explanation: `Orden alfabético: ${sortedNums.map((x) => `${x.num} (${x.word})`).join(' → ')}. Secuencia correcta: ${correctOrder}.`,
  };
}

// ============================================================================
// 2. ATENCIÓN Y RASTREO NUMÉRICO
// ============================================================================
export function generateNumericalAttention(seed: string, difficulty: Difficulty = 2): Question {
  const rng = createRng(`atencion_numerica:${seed}`);
  const variant = rng.pick(['first_odd_from_right', 'first_even_from_left', 'count_digit']);

  if (variant === 'first_odd_from_right' || variant === 'first_even_from_left') {
    const len = difficulty === 1 ? 30 : difficulty === 2 ? 44 : 52;
    const evens = ['0', '2', '4', '6', '8'];
    const odds = ['1', '3', '5', '7', '9'];
    const targetPos = rng.int(5, Math.min(18, len - 8)); // 1-indexed from target end

    const chars: string[] = [];
    if (variant === 'first_odd_from_right') {
      const targetIdx = len - targetPos;
      for (let i = 0; i < len; i++) {
        if (i > targetIdx) {
          chars.push(rng.pick(evens));
        } else if (i === targetIdx) {
          chars.push(rng.pick(odds));
        } else {
          chars.push(rng.bool(0.25) ? rng.pick(odds) : rng.pick(evens));
        }
      }
      const str = chars.join('');
      const distractors = uniqueNumericDistractors(rng, targetPos, [targetPos - 1, targetPos + 1, targetPos + 2, targetPos - 2, targetPos + 4], false, 1);
      const { options, correctOptionId } = buildTextOptions(
        rng,
        `Posición ${targetPos}ª`,
        distractors.map((d) => `Posición ${d}ª`),
      );

      return {
        id: `gen:atencion_numerica:${seed}`,
        source: 'generated',
        category: 'apt_administrativas',
        subcategory: 'atencion_numerica',
        difficulty,
        prompt: '¿En qué posición, empezando por la derecha, aparece el primer número impar en la siguiente relación numérica?',
        stimulusText: str,
        options,
        correctOptionId,
        explanation: `Leyendo de derecha a izquierda, los últimos ${targetPos} dígitos son «${str.slice(targetIdx)}»: el primer impar es «${chars[targetIdx]}», situado en la posición ${targetPos}ª.`,
      };
    } else {
      const targetIdx = targetPos - 1;
      for (let i = 0; i < len; i++) {
        if (i < targetIdx) {
          chars.push(rng.pick(odds));
        } else if (i === targetIdx) {
          chars.push(rng.pick(evens));
        } else {
          chars.push(rng.bool(0.25) ? rng.pick(evens) : rng.pick(odds));
        }
      }
      const str = chars.join('');
      const distractors = uniqueNumericDistractors(rng, targetPos, [targetPos - 1, targetPos + 1, targetPos + 2, targetPos - 2, targetPos + 3], false, 1);
      const { options, correctOptionId } = buildTextOptions(
        rng,
        `Posición ${targetPos}ª`,
        distractors.map((d) => `Posición ${d}ª`),
      );

      return {
        id: `gen:atencion_numerica:${seed}`,
        source: 'generated',
        category: 'apt_administrativas',
        subcategory: 'atencion_numerica',
        difficulty,
        prompt: '¿En qué posición, empezando por la izquierda, aparece el primer número par en la siguiente relación numérica?',
        stimulusText: str,
        options,
        correctOptionId,
        explanation: `Leyendo de izquierda a derecha, los primeros ${targetPos} dígitos son «${str.slice(0, targetPos)}»: el primer par es «${chars[targetIdx]}», en la posición ${targetPos}ª.`,
      };
    }
  }

  // Count exact digit occurrences in a long string
  const len = difficulty === 1 ? 36 : 48;
  const targetDigit = String(rng.int(1, 9));
  const otherDigits = ['0', '1', '2', '3', '4', '5', '6', '7', '8', '9'].filter((d) => d !== targetDigit);
  const count = rng.int(5, 11);
  const arr = [
    ...Array.from({ length: count }, () => targetDigit),
    ...Array.from({ length: len - count }, () => rng.pick(otherDigits)),
  ];
  const str = rng.shuffle(arr).join('');
  const distractors = uniqueNumericDistractors(rng, count, [count - 1, count + 1, count - 2, count + 2], false);
  const { options, correctOptionId } = buildTextOptions(rng, `${count} veces`, distractors.map((d) => `${d} veces`));

  return {
    id: `gen:atencion_numerica:${seed}`,
    source: 'generated',
    category: 'apt_administrativas',
    subcategory: 'atencion_numerica',
    difficulty,
    prompt: `¿Cuántas veces aparece el dígito ${targetDigit} en la siguiente relación numérica?`,
    stimulusText: str,
    options,
    correctOptionId,
    explanation: `Revisando la cadena completa de ${len} dígitos, el número ${targetDigit} aparece exactamente ${count} veces.`,
  };
}

// ============================================================================
// 3. ATENCIÓN VERBAL (CONTEO DE LETRAS DISTINTAS Y VERIFICACIÓN DE CÓDIGOS)
// ============================================================================
const SPANISH_PHRASES: readonly string[] = [
  'Tener algo en la punta de la lengua',
  'A buen entendedor pocas palabras bastan',
  'Más vale pájaro en mano que ciento volando',
  'No por mucho madrugar amanece más temprano',
  'En boca cerrada no entran moscas',
  'Quien mucho abarca poco aprieta',
  'Al mal tiempo buena cara',
  'Dime con quién andas y te diré quién eres',
  'Ojos que no ven corazón que no siente',
  'El saber no ocupa lugar',
  'A palabras necias oídos sordos',
  'Más vale tarde que nunca',
  'Cada maestrillo tiene su librillo',
  'Del dicho al hecho hay mucho trecho',
  'No es oro todo lo que reluce',
  'Perro ladrador poco mordedor',
  'A río revuelto ganancia de pescadores',
  'Camarón que se duerme se lo lleva la corriente',
  'Cuando el río suena agua lleva',
  'Cría fama y échate a dormir',
  'El que busca halla siempre su camino',
  'La práctica hace al maestro',
  'Un clavo saca otro clavo',
  'Vísteme despacio que tengo prisa',
  'Agua pasada no mueve molino',
  'A caballo regalado no le mires el diente',
  'Más vale prevenir que curar',
  'Tanto va el cántaro a la fuente',
  'El movimiento se demuestra andando',
  'La constancia vence lo que la dicha no alcanza',
  'Quien bien te quiere te hará llorar',
  'En casa del herrero cuchillo de palo',
  'Año de nieves año de bienes',
  'Por la boca muere el pez',
  'Lo prometido es deuda',
  'Obras son amores y no buenas razones',
  'La unión hace la fuerza',
  'El tiempo todo lo cura',
  'Quien siembra vientos recoge tempestades',
  'Más discurre un hambriento que cien letrados',
];

function extractUniqueSpanishLetters(phrase: string): string[] {
  const normalized = phrase
    .toLowerCase()
    .replaceAll('á', 'a')
    .replaceAll('é', 'e')
    .replaceAll('í', 'i')
    .replaceAll('ó', 'o')
    .replaceAll('ú', 'u')
    .replaceAll('ü', 'u');

  const set = new Set<string>();
  for (const ch of normalized) {
    if ((ch >= 'a' && ch <= 'z') || ch === 'ñ') {
      set.add(ch);
    }
  }
  return Array.from(set).sort(compareEs);
}

export function generateVerbalAttention(seed: string, difficulty: Difficulty = 2): Question {
  const rng = createRng(`atencion_verbal:${seed}`);

  if (rng.bool(0.6)) {
    const phrase = rng.pick(SPANISH_PHRASES);
    const uniqueLetters = extractUniqueSpanishLetters(phrase);
    const ans = uniqueLetters.length;
    const distractors = uniqueNumericDistractors(rng, ans, [ans - 2, ans - 1, ans + 1, ans + 2, ans + 3], false);
    const { options, correctOptionId } = buildTextOptions(rng, String(ans), distractors.map(String));

    return {
      id: `gen:atencion_verbal:${seed}`,
      source: 'generated',
      category: 'apt_administrativas',
      subcategory: 'atencion_verbal',
      difficulty,
      prompt: '¿Cuántas letras diferentes hay en la siguiente oración? (Sin distinguir mayúsculas ni tildes)',
      stimulusText: phrase,
      options,
      correctOptionId,
      explanation: `Hay exactamente ${ans} letras distintas: ${uniqueLetters.join(', ')}.`,
    };
  }

  // Exact clerical code verification
  const letters = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
  const digits = '0123456789';
  const part1 = Array.from({ length: 3 }, () => letters[rng.int(0, letters.length - 1)]!).join('');
  const part2 = Array.from({ length: 4 }, () => digits[rng.int(0, digits.length - 1)]!).join('');
  const part3 = `${letters[rng.int(0, letters.length - 1)]}${digits[rng.int(0, digits.length - 1)]}${letters[rng.int(0, letters.length - 1)]}`;
  const reference = `${part1}-${part2}-${part3}`;

  const mutateOne = (code: string): string => {
    const idx = rng.pick([0, 1, 2, 4, 5, 6, 7, 9, 10, 11]);
    const chars = code.split('');
    const current = chars[idx]!;
    if (current >= '0' && current <= '9') {
      const replacement = digits[(digits.indexOf(current) + rng.int(1, 8)) % digits.length]!;
      chars[idx] = replacement;
    } else {
      const replacement = letters[(letters.indexOf(current) + rng.int(1, 5)) % letters.length]!;
      chars[idx] = replacement;
    }
    return chars.join('');
  };

  const distractors: string[] = [];
  const seen = new Set<string>([reference]);
  for (let i = 0; i < 30 && distractors.length < 3; i++) {
    const mutated = mutateOne(reference);
    if (!seen.has(mutated)) {
      seen.add(mutated);
      distractors.push(mutated);
    }
  }

  const { options, correctOptionId } = buildTextOptions(rng, reference, distractors);

  return {
    id: `gen:atencion_verbal:${seed}`,
    source: 'generated',
    category: 'apt_administrativas',
    subcategory: 'atencion_verbal',
    difficulty,
    prompt: '¿Cuál de las siguientes referencias coincide exactamente con el código original?',
    stimulusText: reference,
    options,
    correctOptionId,
    explanation: `Solo la opción «${reference}» reproduce exactamente todos los caracteres y dígitos sin alteraciones.`,
  };
}

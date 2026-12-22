import { COMPETENCIES, COMPETENCY_LIST } from '../catalog';
import type {
  CompetencyEvaluationResult,
  CompetencyId,
  CompetencyScoreItem,
  CompetencyTriad,
  CompetencyTriadAnswer,
} from '../types';

/**
 * Evaluador ipsativo de la Prueba Competencial de Tragsa (elección forzosa Mejor / Peor).
 * - Calcula puntuación por cada una de las 6 competencias corporativas.
 * - Mide el índice de consistencia interna comparando pares equivalentes (consistencyGroup).
 * - Genera estimación sobre 20 puntos (escala real Tragsa) y recomendaciones accionables.
 */
export function evaluateCompetencyTest(
  triads: CompetencyTriad[],
  answers: CompetencyTriadAnswer[],
): CompetencyEvaluationResult {
  const answerMap = new Map<string, CompetencyTriadAnswer>();
  for (const a of answers) {
    if (a.mostId !== a.leastId) {
      answerMap.set(a.triadId, a);
    }
  }

  const rawScores = new Map<CompetencyId, number>();
  const minPossible = new Map<CompetencyId, number>();
  const maxPossible = new Map<CompetencyId, number>();

  for (const c of COMPETENCY_LIST) {
    rawScores.set(c.id, 0);
    minPossible.set(c.id, 0);
    maxPossible.set(c.id, 0);
  }

  // Track consistency groups: map group -> array of per-block behavioral choices
  const groupRecords = new Map<
    string,
    Array<{
      mostComp: CompetencyId;
      mostPol: 1 | -1;
      leastComp: CompetencyId;
      leastPol: 1 | -1;
    }>
  >();

  let answeredBlocks = 0;

  for (const triad of triads) {
    const ans = answerMap.get(triad.id);
    if (!ans) continue;
    answeredBlocks++;

    for (const stmt of triad.statements) {
      // If chosen as MOST: +polarity; if chosen as LEAST: -polarity; if middle: 0
      maxPossible.set(stmt.competency, (maxPossible.get(stmt.competency) ?? 0) + 1);
      minPossible.set(stmt.competency, (minPossible.get(stmt.competency) ?? 0) - 1);

      if (stmt.id === ans.mostId) {
        rawScores.set(stmt.competency, (rawScores.get(stmt.competency) ?? 0) + stmt.polarity);
      } else if (stmt.id === ans.leastId) {
        rawScores.set(stmt.competency, (rawScores.get(stmt.competency) ?? 0) - stmt.polarity);
      }
    }

    if (triad.consistencyGroup) {
      const mostStmt = triad.statements.find((s) => s.id === ans.mostId);
      const leastStmt = triad.statements.find((s) => s.id === ans.leastId);
      if (mostStmt && leastStmt) {
        const list = groupRecords.get(triad.consistencyGroup) ?? [];
        list.push({
          mostComp: mostStmt.competency,
          mostPol: mostStmt.polarity,
          leastComp: leastStmt.competency,
          leastPol: leastStmt.polarity,
        });
        groupRecords.set(triad.consistencyGroup, list);
      }
    }
  }

  // Consistency index calculation across paired consistency blocks
  let pairCount = 0;
  let pairScoreSum = 0;
  for (const recs of groupRecords.values()) {
    if (recs.length < 2) continue;
    pairCount++;
    const [r1, r2] = [recs[0]!, recs[1]!];
    let match = 0;
    // Same polarity direction on MOST and LEAST = high consistency
    if (r1.mostComp === r2.mostComp && r1.mostPol === r2.mostPol) {
      match += 0.55;
    } else if (r1.mostPol === r2.mostPol) {
      match += 0.25;
    }
    if (r1.leastComp === r2.leastComp && r1.leastPol === r2.leastPol) {
      match += 0.45;
    } else if (r1.leastPol === r2.leastPol) {
      match += 0.2;
    }
    pairScoreSum += match;
  }

  const consistencyIndex = pairCount > 0 ? Math.round((pairScoreSum / pairCount) * 100) : answeredBlocks > 0 ? 80 : 0;

  let consistencyLabel: CompetencyEvaluationResult['consistencyLabel'];
  if (consistencyIndex >= 82) consistencyLabel = 'Excelente';
  else if (consistencyIndex >= 68) consistencyLabel = 'Buena';
  else if (consistencyIndex >= 50) consistencyLabel = 'Mejorable';
  else consistencyLabel = 'Inconsistente';

  const scores: CompetencyScoreItem[] = COMPETENCY_LIST.map((meta) => {
    const raw = rawScores.get(meta.id) ?? 0;
    const maxP = maxPossible.get(meta.id) ?? 0;
    const minP = minPossible.get(meta.id) ?? 0;
    const span = maxP - minP;
    const normalizedScore = span > 0 ? Math.round(((raw - minP) / span) * 100) : 50;

    let level: CompetencyScoreItem['level'];
    if (normalizedScore >= 78) level = 'Muy alto';
    else if (normalizedScore >= 62) level = 'Alto';
    else if (normalizedScore >= 46) level = 'Medio';
    else level = 'A reforzar';

    return {
      competency: meta.id,
      label: meta.label,
      shortLabel: meta.shortLabel,
      rawScore: raw,
      maxPossible: maxP,
      normalizedScore,
      level,
    };
  });

  const avgCompScore = scores.reduce((acc, s) => acc + s.normalizedScore, 0) / scores.length;
  const minCompScore = Math.min(...scores.map((s) => s.normalizedScore));
  const completionRatio = triads.length > 0 ? answeredBlocks / triads.length : 0;

  // Tragsa competencial puntúa hasta 20 puntos y exige equilibrio + consistencia
  const combinedFactor = (avgCompScore * 0.72 + consistencyIndex * 0.28) / 100;
  const overallScoreOver20 = Number(Math.max(0, Math.min(20, combinedFactor * 20 * completionRatio)).toFixed(2));

  let estimatedAptitude: CompetencyEvaluationResult['estimatedAptitude'];
  if (completionRatio < 0.8 || consistencyIndex < 55 || minCompScore < 38 || overallScoreOver20 < 10.5) {
    estimatedAptitude = 'RIESGO (Revisar consistencia/perfil)';
  } else if (consistencyIndex >= 72 && minCompScore >= 52 && overallScoreOver20 >= 14.5) {
    estimatedAptitude = 'APTO (Perfil sólido)';
  } else {
    estimatedAptitude = 'APTO (Con margen de mejora)';
  }

  const recommendations: string[] = [];

  if (consistencyIndex < 70) {
    recommendations.push(
      `Tu índice de consistencia es del ${consistencyIndex}%. En la prueba real de Tragsa las contradicciones entre bloques equivalentes penalizan fuertemente: responde pensando siempre en tu conducta laboral estable y evita elegir al azar.`,
    );
  } else {
    recommendations.push(
      `Buena consistencia interna (${consistencyIndex}%): tus respuestas mantienen coherencia entre bloques equivalentes, algo clave para superar el filtro eliminatorio.`,
    );
  }

  const weakest = [...scores].sort((a, b) => a.normalizedScore - b.normalizedScore).slice(0, 2);
  for (const w of weakest) {
    if (w.normalizedScore < 65) {
      recommendations.push(
        `Refuerza «${w.label}» (${w.normalizedScore}/100): ${COMPETENCIES[w.competency].tragsaTips}`,
      );
    }
  }

  if (answeredBlocks < triads.length) {
    recommendations.push(
      `Quedaron ${triads.length - answeredBlocks} bloques sin responder. En el examen oficial conviene completar el 100% de las tríadas dentro de los 90 minutos.`,
    );
  }

  if (recommendations.length === 1) {
    recommendations.push(
      'Tu perfil competencial está muy equilibrado en las 6 dimensiones corporativas de Tragsa. Sigue entrenando ritmo para responder con naturalidad y sin dudas.',
    );
  }

  return {
    totalBlocks: triads.length,
    answeredBlocks,
    consistencyIndex,
    consistencyLabel,
    estimatedAptitude,
    overallScoreOver20,
    scores,
    recommendations,
  };
}

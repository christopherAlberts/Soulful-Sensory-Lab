import { SensoryCategory, ScoringType } from '@prisma/client';

export interface QuestionWithResponse {
  id: string;
  category: SensoryCategory;
  scoringType: ScoringType;
  weight: number;
  reverseScoring: boolean;
  response: number;
}

export interface CategoryScores {
  seeking: number;
  avoidance: number;
  seekingNormalized: number;
  avoidanceNormalized: number;
  seekingClassification: 'High' | 'Moderate' | 'Low';
  avoidanceClassification: 'High' | 'Moderate' | 'Low';
  interpretation: string;
}

/** Dunn (1997) Sensory Profile quadrant model */
export interface SensoryQuadrantScores {
  lowRegistration: number;   // low seeking + low avoidance (high threshold, passive)
  sensationSeeking: number; // high seeking + low avoidance (high threshold, active)
  sensorySensitivity: number; // low seeking + high avoidance (low threshold, passive)
  sensationAvoiding: number; // high avoidance (low threshold, active)
  dominantQuadrant: 'lowRegistration' | 'sensationSeeking' | 'sensorySensitivity' | 'sensationAvoiding' | 'balanced';
  interpretation: string;
}

export interface ScoringResult {
  categories: Record<SensoryCategory, CategoryScores>;
  raw: Record<string, { seeking: number; avoidance: number }>;
  sensoryQuadrants?: SensoryQuadrantScores;
}

function adjustScore(response: number, reverseScoring: boolean): number {
  return reverseScoring ? 6 - response : response;
}

function classify(score: number): 'High' | 'Moderate' | 'Low' {
  if (score >= 70) return 'High';
  if (score >= 40) return 'Moderate';
  return 'Low';
}

function getInterpretation(seeking: string, avoidance: string): string {
  const s = seeking as 'High' | 'Moderate' | 'Low';
  const a = avoidance as 'High' | 'Moderate' | 'Low';

  if (s === 'High' && a === 'Low') return 'Sensory Seeking';
  if (s === 'Low' && a === 'High') return 'Sensory Avoiding';
  if (s === 'High' && a === 'High') return 'Mixed Profile';
  if (s === 'Low' && a === 'Low') return 'Under-responsive';
  if (s === 'Moderate' && a === 'Moderate') return 'Balanced';
  return 'Mixed Profile';
}

export function calculateScores(questions: QuestionWithResponse[]): ScoringResult {
  const categories = Object.values(SensoryCategory);
  const result: Record<string, { seeking: number; avoidance: number; seekingMax: number; avoidanceMax: number }> = {};

  for (const cat of categories) {
    result[cat] = { seeking: 0, avoidance: 0, seekingMax: 0, avoidanceMax: 0 };
  }

  for (const q of questions) {
    if (q.response === 6) continue;
    const adjusted = adjustScore(q.response, q.reverseScoring);
    const weighted = adjusted * q.weight;
    const maxForQuestion = 5 * q.weight;

    result[q.category].seekingMax += q.scoringType === 'SEEKING' ? maxForQuestion : 0;
    result[q.category].avoidanceMax += q.scoringType === 'SENSITIVE' ? maxForQuestion : 0;

    if (q.scoringType === 'SEEKING') {
      result[q.category].seeking += weighted;
    } else if (q.scoringType === 'SENSITIVE') {
      result[q.category].avoidance += weighted;
    }
  }

  const categoryScores: Record<SensoryCategory, CategoryScores> = {} as any;

  for (const cat of categories) {
    const r = result[cat];
    const seekingNorm = r.seekingMax > 0 ? (r.seeking / r.seekingMax) * 100 : 0;
    const avoidanceNorm = r.avoidanceMax > 0 ? (r.avoidance / r.avoidanceMax) * 100 : 0;

    categoryScores[cat] = {
      seeking: r.seeking,
      avoidance: r.avoidance,
      seekingNormalized: Math.round(seekingNorm * 10) / 10,
      avoidanceNormalized: Math.round(avoidanceNorm * 10) / 10,
      seekingClassification: classify(seekingNorm),
      avoidanceClassification: classify(avoidanceNorm),
      interpretation: getInterpretation(
        classify(seekingNorm),
        classify(avoidanceNorm)
      ),
    };
  }

  const raw: Record<string, { seeking: number; avoidance: number }> = {};
  for (const cat of categories) {
    raw[cat] = {
      seeking: result[cat].seeking,
      avoidance: result[cat].avoidance,
    };
  }

  const sensoryQuadrants = computeSensoryQuadrants(categoryScores);

  return { categories: categoryScores, raw, sensoryQuadrants };
}

/** Dunn (1997) quadrant model: maps seeking/avoidance patterns to four quadrants */
function computeSensoryQuadrants(
  categoryScores: Record<SensoryCategory, CategoryScores>
): SensoryQuadrantScores {
  const cats = Object.values(SensoryCategory);
  let sumSeek = 0, sumAvoid = 0, n = 0;
  for (const c of cats) {
    const s = categoryScores[c];
    if (!s) continue;
    sumSeek += s.seekingNormalized;
    sumAvoid += s.avoidanceNormalized;
    n++;
  }
  const avgSeek = n > 0 ? sumSeek / n : 0;
  const avgAvoid = n > 0 ? sumAvoid / n : 0;

  // Quadrant scores (0-100): Dunn model mapping
  // Low Registration: high threshold, passive = both low
  const lowRegistration = Math.round(Math.min(100, ((100 - avgSeek) * (100 - avgAvoid)) / 100));
  // Sensation Seeking: high threshold, active = high seek, low avoid
  const sensationSeeking = Math.round(Math.min(100, (avgSeek * (100 - avgAvoid)) / 100));
  // Sensory Sensitivity: low threshold, passive = low seek, high avoid
  const sensorySensitivity = Math.round(Math.min(100, (avgAvoid * (100 - avgSeek)) / 100));
  // Sensation Avoiding: low threshold, active = high avoid
  const sensationAvoiding = Math.round(Math.min(100, avgAvoid));

  const quadrants = [
    { id: 'lowRegistration' as const, score: lowRegistration },
    { id: 'sensationSeeking' as const, score: sensationSeeking },
    { id: 'sensorySensitivity' as const, score: sensorySensitivity },
    { id: 'sensationAvoiding' as const, score: sensationAvoiding },
  ];
  const sorted = [...quadrants].sort((a, b) => b.score - a.score);
  const dominant = sorted[0].score >= 35 ? sorted[0].id : 'balanced';

  let interpretation = 'Balanced sensory processing.';
  if (dominant === 'lowRegistration') interpretation = 'Low registration pattern: may not notice sensory input readily.';
  else if (dominant === 'sensationSeeking') interpretation = 'Sensation seeking pattern: actively seeks sensory input.';
  else if (dominant === 'sensorySensitivity') interpretation = 'Sensory sensitivity pattern: notices input easily and may avoid.';
  else if (dominant === 'sensationAvoiding') interpretation = 'Sensation avoiding pattern: actively avoids sensory input.';

  return {
    lowRegistration,
    sensationSeeking,
    sensorySensitivity,
    sensationAvoiding,
    dominantQuadrant: dominant,
    interpretation,
  };
}

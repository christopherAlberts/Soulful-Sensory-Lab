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

export interface ScoringResult {
  categories: Record<SensoryCategory, CategoryScores>;
  raw: Record<string, { seeking: number; avoidance: number }>;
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
    result[q.category].avoidanceMax += q.scoringType === 'AVOIDANCE' ? maxForQuestion : 0;

    if (q.scoringType === 'SEEKING') {
      result[q.category].seeking += weighted;
    } else {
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

  return { categories: categoryScores, raw };
}

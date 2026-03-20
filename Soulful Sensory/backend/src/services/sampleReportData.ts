/**
 * Builds sample report data for PDF/web preview based on selected assessments.
 */

import { SensoryCategory } from '@prisma/client';
import type { ScoringResult } from './scoring';
import type { SentimentResult, AdditionalScores } from './pdfReport';

const CATEGORY_ORDER: SensoryCategory[] = [
  'VISUAL', 'AUDITORY', 'TACTILE', 'PROPRIOCEPTIVE', 'VESTIBULAR', 'OLFACTORY', 'GUSTATORY',
];

function makeCategoryScore(
  seekingNorm: number,
  avoidanceNorm: number,
  interpretation: string
): { seeking: number; avoidance: number; seekingNormalized: number; avoidanceNormalized: number; seekingClassification: 'High' | 'Moderate' | 'Low'; avoidanceClassification: 'High' | 'Moderate' | 'Low'; interpretation: string } {
  const seekingClass = seekingNorm >= 70 ? 'High' : seekingNorm >= 40 ? 'Moderate' : 'Low';
  const avoidanceClass = avoidanceNorm >= 70 ? 'High' : avoidanceNorm >= 40 ? 'Moderate' : 'Low';
  return {
    seeking: seekingNorm,
    avoidance: avoidanceNorm,
    seekingNormalized: seekingNorm,
    avoidanceNormalized: avoidanceNorm,
    seekingClassification: seekingClass,
    avoidanceClassification: avoidanceClass,
    interpretation,
  };
}

type CategoryScore = ReturnType<typeof makeCategoryScore>;
const SAMPLE_CATEGORIES: Record<SensoryCategory, CategoryScore> = {
  VISUAL: makeCategoryScore(65, 42, 'Sensory Seeking'),
  AUDITORY: makeCategoryScore(48, 72, 'Sensory Avoiding'),
  TACTILE: makeCategoryScore(55, 38, 'Sensory Seeking'),
  PROPRIOCEPTIVE: makeCategoryScore(70, 25, 'Sensory Seeking'),
  VESTIBULAR: makeCategoryScore(35, 68, 'Sensory Avoiding'),
  OLFACTORY: makeCategoryScore(42, 58, 'Sensory Avoiding'),
  GUSTATORY: makeCategoryScore(60, 45, 'Mixed Profile'),
};

const SAMPLE_QUADRANTS = {
  lowRegistration: 18,
  sensationSeeking: 42,
  sensorySensitivity: 35,
  sensationAvoiding: 48,
  dominantQuadrant: 'sensationAvoiding' as const,
  interpretation: 'Sensation avoiding pattern: actively avoids sensory input.',
};

export function buildSampleReportData(assessments: string[]): {
  scores: ScoringResult;
  sentimentScores: SentimentResult | null;
  additionalScores: AdditionalScores | null;
} {
  const hasSensory = assessments.includes('sensory');
  const hasSentiment = assessments.includes('sentiment');

  const categories = hasSensory ? { ...SAMPLE_CATEGORIES } : ({} as Record<SensoryCategory, CategoryScore>);
  const raw: Record<string, { seeking: number; avoidance: number }> = {};
  for (const c of CATEGORY_ORDER) {
    if (categories[c]) raw[c] = { seeking: categories[c].seeking, avoidance: categories[c].avoidance };
  }

  const scores: ScoringResult = {
    categories,
    raw,
    sensoryQuadrants: hasSensory ? SAMPLE_QUADRANTS : undefined,
  };

  const sentimentScores: SentimentResult | null = hasSentiment
    ? {
        depressionScore: 0.3,
        overallMood: 0.65,
        interpretation: 'Mild low mood with preserved interest.',
        moodLabel: 'moderate',
        summary: 'Patient reports moderate mood with some low mood indicators. Consider follow-up if symptoms persist.',
      }
    : null;

  const additionalScores: AdditionalScores = {};
  if (assessments.includes('phq9')) {
    additionalScores.phq9 = { total: 8, interpretation: 'mild', interpretationText: 'Mild depression. Monitor and consider follow-up.' };
  }
  if (assessments.includes('gad7')) {
    additionalScores.gad7 = { total: 6, interpretation: 'mild', interpretationText: 'Mild anxiety. Monitor and consider follow-up.' };
  }
  if (assessments.includes('pss4')) {
    additionalScores.pss4 = { total: 7, interpretation: 'moderate', interpretationText: 'Moderate perceived stress.' };
  }
  if (assessments.includes('who5')) {
    additionalScores.who5 = { rawTotal: 15, index: 60, interpretation: 'good', interpretationText: 'Good well-being.' };
  }
  if (assessments.includes('k10')) {
    additionalScores.k10 = { total: 18, interpretation: 'moderate', interpretationText: 'Moderate psychological distress.' };
  }
  if (assessments.includes('cdrisc10')) {
    additionalScores.cdrisc10 = { total: 28, interpretation: 'good', interpretationText: 'Good resilience.' };
  }
  if (assessments.includes('rosenberg')) {
    additionalScores.rosenberg = { total: 22, interpretation: 'moderate', interpretationText: 'Moderate self-esteem.' };
  }
  if (assessments.includes('pcl5')) {
    additionalScores.pcl5 = { total: 35, interpretation: 'moderate', interpretationText: 'Probable PTSD. Consider diagnostic assessment.', probablePtsd: true };
  }
  if (assessments.includes('ace')) {
    additionalScores.ace = { total: 5, interpretation: 'high', interpretationText: 'High ACE score. Trauma-informed care may be beneficial.' };
  }
  if (assessments.includes('eq5d')) {
    additionalScores.eq5d = {
      dimensions: { mobility: 1, selfCare: 1, usualActivities: 2, pain: 2, anxiety: 2 },
      indexScore: 75,
      interpretation: 'Good health-related quality of life.',
    };
  }
  if (assessments.includes('aq10')) {
    additionalScores.aq10 = { total: 4, interpretation: 'below_threshold', interpretationText: 'Below threshold.', suggestReferral: false };
  }
  if (assessments.includes('isi')) {
    additionalScores.isi = { total: 10, interpretation: 'subthreshold', interpretationText: 'Subthreshold insomnia.' };
  }
  if (assessments.includes('phq2')) {
    additionalScores.phq2 = { total: 2, interpretation: 'negative', interpretationText: 'Below threshold.' };
  }
  if (assessments.includes('gad2')) {
    additionalScores.gad2 = { total: 3, interpretation: 'positive', interpretationText: 'GAD-2 ≥3 suggests follow-up with full GAD-7.' };
  }
  if (assessments.includes('catq')) {
    additionalScores.catq = { total: 95, compensation: 32, masking: 30, assimilation: 33, interpretation: 'typical', interpretationText: 'Typical range.' };
  }
  if (assessments.includes('raads14')) {
    additionalScores.raads14 = { total: 12, interpretation: 'below_threshold', interpretationText: 'Below threshold.', suggestReferral: false };
  }
  if (assessments.includes('spsq10')) {
    additionalScores.spsq10 = { total: 28, interpretation: 'moderate', interpretationText: 'Moderate sensory sensitivity.' };
  }
  if (assessments.includes('overload')) {
    additionalScores.overload = { total: 8, interpretation: 'moderate', interpretationText: 'Moderate sensory overload.' };
  }
  if (assessments.includes('intero')) {
    additionalScores.intero = { total: 18, interpretation: 'moderate', interpretationText: 'Moderate body awareness.' };
  }
  if (assessments.includes('burnout')) {
    additionalScores.burnout = { total: 14, interpretation: 'moderate', interpretationText: 'Moderate burnout indicators.' };
  }

  const compositeComponents = ['who5', 'phq9', 'gad7', 'k10'].filter((id) => assessments.includes(id));
  if (compositeComponents.length > 0) {
    additionalScores.compositeMentalHealth = {
      index: 62,
      components: compositeComponents.map((id) => id.toUpperCase()),
      interpretation: 'Moderate overall mental health.',
    };
  }

  if (hasSensory && ['phq9', 'gad7', 'who5', 'k10'].some((id) => assessments.includes(id))) {
    additionalScores.sensoryMentalHealthCorrelation = {
      insights: ['Sensation avoiding/sensitivity patterns may correlate with elevated anxiety.'],
      summary: 'Sensation avoiding/sensitivity patterns may correlate with elevated anxiety.',
    };
  }

  const hasPcl5 = assessments.includes('pcl5');
  const hasAce = assessments.includes('ace');
  if (hasPcl5 || hasAce) {
    additionalScores.clinicalFlags = {
      suicideRisk: false,
      probablePtsd: hasPcl5,
      highAce: hasAce,
      combinedAnxietyDepression: false,
    };
  }

  return {
    scores,
    sentimentScores,
    additionalScores: Object.keys(additionalScores).length > 0 ? additionalScores : null,
  };
}

/** Synthetic item-level responses for preview integrations (Awell cross-check). Totals match sample PHQ-9/GAD-7 scores. */
export function buildSampleStandardizedResponses(assessments: string[]): Record<string, Record<string, number>> | null {
  const out: Record<string, Record<string, number>> = {};
  if (assessments.includes('phq9')) {
    const row: Record<string, number> = {};
    for (let i = 1; i <= 9; i++) row[`phq9_q${i}`] = i <= 8 ? 1 : 0;
    out.phq9 = row;
  }
  if (assessments.includes('gad7')) {
    const row: Record<string, number> = {};
    for (let i = 1; i <= 7; i++) row[`gad7_q${i}`] = i <= 6 ? 1 : 0;
    out.gad7 = row;
  }
  return Object.keys(out).length > 0 ? out : null;
}

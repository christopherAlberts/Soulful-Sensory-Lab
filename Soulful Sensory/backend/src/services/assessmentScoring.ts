/**
 * Scoring for standardized assessments.
 * Includes clinical flags, composite indices, and advanced algorithms.
 */

export interface Phq9Result {
  total: number;       // 0-27
  interpretation: 'minimal' | 'mild' | 'moderate' | 'moderately_severe' | 'severe';
  interpretationText: string;
  clinicalFlags?: string[];  // e.g. suicide risk (item 9)
}

export interface Gad7Result {
  total: number;       // 0-21
  interpretation: 'minimal' | 'mild' | 'moderate' | 'severe';
  interpretationText: string;
}

export interface Pss4Result {
  total: number;       // 0-16
  interpretation: 'low' | 'moderate' | 'high';
  interpretationText: string;
}

export interface Who5Result {
  rawTotal: number;    // 0-25
  index: number;       // 0-100 (rawTotal * 4)
  interpretation: 'poor' | 'low' | 'moderate' | 'good' | 'excellent';
  interpretationText: string;
}

export interface K10Result {
  total: number;       // 10-50
  interpretation: 'low' | 'moderate' | 'high' | 'very_high';
  interpretationText: string;
}

export interface Cdrisc10Result {
  total: number;       // 0-40
  interpretation: 'low' | 'moderate' | 'good' | 'high';
  interpretationText: string;
}

export interface RosenbergResult {
  total: number;       // 0-30
  interpretation: 'low' | 'moderate' | 'high';
  interpretationText: string;
}

export interface Pcl5Result {
  total: number;       // 0-80
  interpretation: 'minimal' | 'mild' | 'moderate' | 'moderately_severe' | 'severe';
  interpretationText: string;
  probablePtsd: boolean;  // cutoff 31-33
}

export interface AceResult {
  total: number;       // 0-10
  interpretation: 'low' | 'moderate' | 'high';
  interpretationText: string;
}

export interface Eq5dResult {
  dimensions: Record<string, number>;  // mobility, selfCare, usualActivities, pain, anxiety
  indexScore: number;  // simplified 0-100 (lower = more problems)
  interpretation: string;
}

export interface ClinicalFlags {
  suicideRisk?: boolean;      // PHQ-9 item 9
  probablePtsd?: boolean;     // PCL-5 >= 31
  highAce?: boolean;          // ACE >= 4
  combinedAnxietyDepression?: boolean;  // PHQ-9 and GAD-7 both elevated
}

export interface CompositeMentalHealth {
  index: number;       // 0-100, higher = better
  components: string[];
  interpretation: string;
}

export interface SensoryQuadrantScores {
  lowRegistration: number;
  sensationSeeking: number;
  sensorySensitivity: number;
  sensationAvoiding: number;
  dominantQuadrant: string;
  interpretation: string;
}

export interface SensoryMentalHealthCorrelation {
  insights: string[];
  summary: string;
}

export type AdditionalScores = {
  phq9?: Phq9Result;
  gad7?: Gad7Result;
  pss4?: Pss4Result;
  who5?: Who5Result;
  k10?: K10Result;
  cdrisc10?: Cdrisc10Result;
  rosenberg?: RosenbergResult;
  pcl5?: Pcl5Result;
  ace?: AceResult;
  eq5d?: Eq5dResult;
  clinicalFlags?: ClinicalFlags;
  compositeMentalHealth?: CompositeMentalHealth;
  sensoryMentalHealthCorrelation?: SensoryMentalHealthCorrelation;
};

export function scorePhq9(responses: Record<string, number>): Phq9Result | null {
  const ids = ['phq9_q1', 'phq9_q2', 'phq9_q3', 'phq9_q4', 'phq9_q5', 'phq9_q6', 'phq9_q7', 'phq9_q8', 'phq9_q9'];
  let total = 0;
  for (const id of ids) {
    const v = responses[id];
    if (typeof v !== 'number' || v < 0 || v > 3) return null;
    total += v;
  }
  let interpretation: Phq9Result['interpretation'] = 'minimal';
  let interpretationText = 'Minimal or no depression.';
  if (total >= 20) {
    interpretation = 'severe';
    interpretationText = 'Severe depression. Clinical follow-up recommended.';
  } else if (total >= 15) {
    interpretation = 'moderately_severe';
    interpretationText = 'Moderately severe depression. Treatment is warranted.';
  } else if (total >= 10) {
    interpretation = 'moderate';
    interpretationText = 'Moderate depression. Consider treatment options.';
  } else if (total >= 5) {
    interpretation = 'mild';
    interpretationText = 'Mild depression. Monitor and consider follow-up.';
  }
  const clinicalFlags: string[] = [];
  const q9 = responses['phq9_q9'];
  if (typeof q9 === 'number' && q9 > 0) {
    clinicalFlags.push('PHQ-9 item 9 (suicidal ideation) endorsed — assess suicide risk');
  }
  return { total, interpretation, interpretationText, clinicalFlags: clinicalFlags.length > 0 ? clinicalFlags : undefined };
}

export function scoreGad7(responses: Record<string, number>): Gad7Result | null {
  const ids = ['gad7_q1', 'gad7_q2', 'gad7_q3', 'gad7_q4', 'gad7_q5', 'gad7_q6', 'gad7_q7'];
  let total = 0;
  for (const id of ids) {
    const v = responses[id];
    if (typeof v !== 'number' || v < 0 || v > 3) return null;
    total += v;
  }
  let interpretation: Gad7Result['interpretation'] = 'minimal';
  let interpretationText = 'Minimal anxiety.';
  if (total >= 15) {
    interpretation = 'severe';
    interpretationText = 'Severe anxiety. Clinical follow-up recommended.';
  } else if (total >= 10) {
    interpretation = 'moderate';
    interpretationText = 'Moderate anxiety. Consider treatment options.';
  } else if (total >= 5) {
    interpretation = 'mild';
    interpretationText = 'Mild anxiety. Monitor and consider follow-up.';
  }
  return { total, interpretation, interpretationText };
}

export function scorePss4(responses: Record<string, number>): Pss4Result | null {
  // Q1, Q4: direct (0-4). Q2, Q3: reverse (4 - raw)
  const q1 = responses['pss4_q1'];
  const q2 = responses['pss4_q2'];
  const q3 = responses['pss4_q3'];
  const q4 = responses['pss4_q4'];
  if (
    typeof q1 !== 'number' || q1 < 0 || q1 > 4 ||
    typeof q2 !== 'number' || q2 < 0 || q2 > 4 ||
    typeof q3 !== 'number' || q3 < 0 || q3 > 4 ||
    typeof q4 !== 'number' || q4 < 0 || q4 > 4
  ) return null;
  const total = q1 + (4 - q2) + (4 - q3) + q4; // 0-16
  let interpretation: Pss4Result['interpretation'] = 'low';
  let interpretationText = 'Low perceived stress.';
  if (total >= 12) {
    interpretation = 'high';
    interpretationText = 'High perceived stress. Consider stress management strategies.';
  } else if (total >= 6) {
    interpretation = 'moderate';
    interpretationText = 'Moderate perceived stress.';
  }
  return { total, interpretation, interpretationText };
}

export function scoreWho5(responses: Record<string, number>): Who5Result | null {
  const ids = ['who5_q1', 'who5_q2', 'who5_q3', 'who5_q4', 'who5_q5'];
  let rawTotal = 0;
  for (const id of ids) {
    const v = responses[id];
    if (typeof v !== 'number' || v < 0 || v > 5) return null;
    rawTotal += v;
  }
  const index = rawTotal * 4; // 0-100
  let interpretation: Who5Result['interpretation'] = 'moderate';
  let interpretationText = 'Moderate well-being.';
  if (index >= 68) {
    interpretation = 'excellent';
    interpretationText = 'Good well-being.';
  } else if (index >= 52) {
    interpretation = 'good';
    interpretationText = 'Good well-being.';
  } else if (index >= 28) {
    interpretation = 'moderate';
    interpretationText = 'Moderate well-being. May warrant further assessment.';
  } else if (index >= 13) {
    interpretation = 'low';
    interpretationText = 'Low well-being. Consider follow-up.';
  } else {
    interpretation = 'poor';
    interpretationText = 'Poor well-being. Clinical assessment recommended.';
  }
  return { rawTotal, index, interpretation, interpretationText };
}

export function scoreK10(responses: Record<string, number>): K10Result | null {
  const ids = ['k10_q1', 'k10_q2', 'k10_q3', 'k10_q4', 'k10_q5', 'k10_q6', 'k10_q7', 'k10_q8', 'k10_q9', 'k10_q10'];
  let total = 0;
  for (const id of ids) {
    const v = responses[id];
    if (typeof v !== 'number' || v < 1 || v > 5) return null;
    total += v;
  }
  let interpretation: K10Result['interpretation'] = 'low';
  let interpretationText = 'Low psychological distress.';
  if (total >= 30) {
    interpretation = 'very_high';
    interpretationText = 'Very high psychological distress. Clinical assessment recommended.';
  } else if (total >= 22) {
    interpretation = 'high';
    interpretationText = 'High psychological distress. Consider follow-up.';
  } else if (total >= 16) {
    interpretation = 'moderate';
    interpretationText = 'Moderate psychological distress.';
  }
  return { total, interpretation, interpretationText };
}

export function scoreCdrisc10(responses: Record<string, number>): Cdrisc10Result | null {
  const ids = ['cdrisc_q1', 'cdrisc_q2', 'cdrisc_q3', 'cdrisc_q4', 'cdrisc_q5', 'cdrisc_q6', 'cdrisc_q7', 'cdrisc_q8', 'cdrisc_q9', 'cdrisc_q10'];
  let total = 0;
  for (const id of ids) {
    const v = responses[id];
    if (typeof v !== 'number' || v < 0 || v > 4) return null;
    total += v;
  }
  let interpretation: Cdrisc10Result['interpretation'] = 'moderate';
  let interpretationText = 'Moderate resilience.';
  if (total >= 32) {
    interpretation = 'high';
    interpretationText = 'High resilience.';
  } else if (total >= 24) {
    interpretation = 'good';
    interpretationText = 'Good resilience.';
  } else if (total < 18) {
    interpretation = 'low';
    interpretationText = 'Lower resilience. May benefit from resilience-building strategies.';
  }
  return { total, interpretation, interpretationText };
}

export function scoreRosenberg(responses: Record<string, number>): RosenbergResult | null {
  const reverseItems = ['rosenberg_q2', 'rosenberg_q5', 'rosenberg_q6', 'rosenberg_q8', 'rosenberg_q9'];
  const allIds = ['rosenberg_q1', 'rosenberg_q2', 'rosenberg_q3', 'rosenberg_q4', 'rosenberg_q5', 'rosenberg_q6', 'rosenberg_q7', 'rosenberg_q8', 'rosenberg_q9', 'rosenberg_q10'];
  let total = 0;
  for (const id of allIds) {
    const v = responses[id];
    if (typeof v !== 'number' || v < 0 || v > 3) return null;
    total += reverseItems.includes(id) ? (3 - v) : v;
  }
  let interpretation: RosenbergResult['interpretation'] = 'moderate';
  let interpretationText = 'Moderate self-esteem.';
  if (total >= 25) {
    interpretation = 'high';
    interpretationText = 'High self-esteem.';
  } else if (total < 15) {
    interpretation = 'low';
    interpretationText = 'Low self-esteem. May warrant further discussion.';
  }
  return { total, interpretation, interpretationText };
}

export function scorePcl5(responses: Record<string, number>): Pcl5Result | null {
  const ids = ['pcl5_q1', 'pcl5_q2', 'pcl5_q3', 'pcl5_q4', 'pcl5_q5', 'pcl5_q6', 'pcl5_q7', 'pcl5_q8', 'pcl5_q9', 'pcl5_q10', 'pcl5_q11', 'pcl5_q12', 'pcl5_q13', 'pcl5_q14', 'pcl5_q15', 'pcl5_q16', 'pcl5_q17', 'pcl5_q18', 'pcl5_q19', 'pcl5_q20'];
  let total = 0;
  for (const id of ids) {
    const v = responses[id];
    if (typeof v !== 'number' || v < 0 || v > 4) return null;
    total += v;
  }
  const probablePtsd = total >= 31;
  let interpretation: Pcl5Result['interpretation'] = 'minimal';
  let interpretationText = 'Minimal PTSD symptoms.';
  if (total >= 51) {
    interpretation = 'severe';
    interpretationText = 'Severe PTSD symptoms. Clinical follow-up recommended.';
  } else if (total >= 38) {
    interpretation = 'moderately_severe';
    interpretationText = 'Moderately severe PTSD symptoms. Treatment warranted.';
  } else if (total >= 31) {
    interpretation = 'moderate';
    interpretationText = 'Probable PTSD. Consider diagnostic assessment.';
  } else if (total >= 21) {
    interpretation = 'mild';
    interpretationText = 'Mild PTSD symptoms. Monitor.';
  }
  return { total, interpretation, interpretationText, probablePtsd };
}

export function scoreAce(responses: Record<string, number>): AceResult | null {
  const ids = ['ace_q1', 'ace_q2', 'ace_q3', 'ace_q4', 'ace_q5', 'ace_q6', 'ace_q7', 'ace_q8', 'ace_q9', 'ace_q10'];
  let total = 0;
  for (const id of ids) {
    const v = responses[id];
    if (typeof v !== 'number' || v < 0 || v > 1) return null;
    total += v;
  }
  let interpretation: AceResult['interpretation'] = 'low';
  let interpretationText = 'Low ACE score.';
  if (total >= 4) {
    interpretation = 'high';
    interpretationText = 'High ACE score. Associated with increased health risks. Trauma-informed care may be beneficial.';
  } else if (total >= 2) {
    interpretation = 'moderate';
    interpretationText = 'Moderate ACE score.';
  }
  return { total, interpretation, interpretationText };
}

export function scoreEq5d(responses: Record<string, number>): Eq5dResult | null {
  const dims = ['eq5d_q1', 'eq5d_q2', 'eq5d_q3', 'eq5d_q4', 'eq5d_q5'];
  const labels = ['mobility', 'selfCare', 'usualActivities', 'pain', 'anxiety'];
  const dimensions: Record<string, number> = {};
  let sum = 0;
  for (let i = 0; i < dims.length; i++) {
    const v = responses[dims[i]];
    if (typeof v !== 'number' || v < 1 || v > 5) return null;
    dimensions[labels[i]] = v;
    sum += v;
  }
  const indexScore = Math.round(100 - ((sum - 5) / 20) * 100);  // 5=best -> 100, 25=worst -> 0
  let interpretation = 'Moderate health-related quality of life.';
  if (indexScore >= 80) interpretation = 'Good health-related quality of life.';
  else if (indexScore < 50) interpretation = 'Lower health-related quality of life.';
  return { dimensions, indexScore: Math.max(0, Math.min(100, indexScore)), interpretation };
}

export function computeClinicalFlags(scores: AdditionalScores): ClinicalFlags {
  const flags: ClinicalFlags = {};
  if (scores.phq9?.clinicalFlags?.some((f) => f.includes('suicidal'))) flags.suicideRisk = true;
  if (scores.pcl5?.probablePtsd) flags.probablePtsd = true;
  if (scores.ace && scores.ace.total >= 4) flags.highAce = true;
  if (scores.phq9 && scores.gad7 && scores.phq9.total >= 10 && scores.gad7.total >= 10) {
    flags.combinedAnxietyDepression = true;
  }
  return flags;
}

export function computeSensoryMentalHealthCorrelation(
  sensoryQuadrants: SensoryQuadrantScores | undefined,
  scores: AdditionalScores
): SensoryMentalHealthCorrelation | null {
  if (!sensoryQuadrants) return null;
  const insights: string[] = [];
  const d = sensoryQuadrants.dominantQuadrant;

  if (scores.gad7 && scores.gad7.total >= 10) {
    if (d === 'sensationAvoiding' || d === 'sensorySensitivity') {
      insights.push('Sensation avoiding/sensitivity patterns may correlate with elevated anxiety.');
    }
  }
  if (scores.phq9 && scores.phq9.total >= 10) {
    if (d === 'lowRegistration' || d === 'sensationAvoiding') {
      insights.push('Sensory profile may relate to depression symptoms; consider sensory-based interventions.');
    }
  }
  if (scores.pcl5?.probablePtsd) {
    if (d === 'sensorySensitivity' || d === 'sensationAvoiding') {
      insights.push('Sensory sensitivity/avoiding patterns are common in PTSD; trauma-informed sensory approaches may help.');
    }
  }
  if (scores.ace && scores.ace.total >= 4) {
    if (d === 'sensorySensitivity' || d === 'sensationAvoiding') {
      insights.push('High ACE score with sensory sensitivity suggests trauma-informed, sensory-aware care.');
    }
  }
  if (scores.cdrisc10 && scores.cdrisc10.total < 24 && (d === 'sensationSeeking' || d === 'lowRegistration')) {
    insights.push('Lower resilience with sensation seeking/low registration may benefit from structured sensory regulation strategies.');
  }

  if (insights.length === 0) return null;
  const summary = insights.length === 1
    ? insights[0]
    : `Several sensory–mental health patterns noted. ${insights.join(' ')}`;
  return { insights, summary };
}

export function computeCompositeMentalHealth(scores: AdditionalScores): CompositeMentalHealth | null {
  const components: string[] = [];
  let sum = 0;
  let count = 0;
  if (scores.who5) {
    components.push('WHO-5');
    sum += scores.who5.index;
    count++;
  }
  if (scores.phq9) {
    components.push('PHQ-9');
    sum += 100 - (scores.phq9.total / 27) * 100;
    count++;
  }
  if (scores.gad7) {
    components.push('GAD-7');
    sum += 100 - (scores.gad7.total / 21) * 100;
    count++;
  }
  if (scores.k10) {
    components.push('K10');
    sum += 100 - ((scores.k10.total - 10) / 40) * 100;
    count++;
  }
  if (count === 0) return null;
  const index = Math.round(sum / count);
  let interpretation = 'Moderate overall mental health.';
  if (index >= 70) interpretation = 'Good overall mental health.';
  else if (index < 40) interpretation = 'Lower overall mental health. Consider comprehensive assessment.';
  return { index, components, interpretation };
}

export function scoreStandardizedAssessments(
  assessments: string[],
  standardizedResponses: Record<string, Record<string, number>>
): AdditionalScores {
  const result: AdditionalScores = {};
  if (assessments.includes('phq9') && standardizedResponses.phq9) {
    const r = scorePhq9(standardizedResponses.phq9);
    if (r) result.phq9 = r;
  }
  if (assessments.includes('gad7') && standardizedResponses.gad7) {
    const r = scoreGad7(standardizedResponses.gad7);
    if (r) result.gad7 = r;
  }
  if (assessments.includes('pss4') && standardizedResponses.pss4) {
    const r = scorePss4(standardizedResponses.pss4);
    if (r) result.pss4 = r;
  }
  if (assessments.includes('who5') && standardizedResponses.who5) {
    const r = scoreWho5(standardizedResponses.who5);
    if (r) result.who5 = r;
  }
  if (assessments.includes('k10') && standardizedResponses.k10) {
    const r = scoreK10(standardizedResponses.k10);
    if (r) result.k10 = r;
  }
  if (assessments.includes('cdrisc10') && standardizedResponses.cdrisc10) {
    const r = scoreCdrisc10(standardizedResponses.cdrisc10);
    if (r) result.cdrisc10 = r;
  }
  if (assessments.includes('rosenberg') && standardizedResponses.rosenberg) {
    const r = scoreRosenberg(standardizedResponses.rosenberg);
    if (r) result.rosenberg = r;
  }
  if (assessments.includes('pcl5') && standardizedResponses.pcl5) {
    const r = scorePcl5(standardizedResponses.pcl5);
    if (r) result.pcl5 = r;
  }
  if (assessments.includes('ace') && standardizedResponses.ace) {
    const r = scoreAce(standardizedResponses.ace);
    if (r) result.ace = r;
  }
  if (assessments.includes('eq5d') && standardizedResponses.eq5d) {
    const r = scoreEq5d(standardizedResponses.eq5d);
    if (r) result.eq5d = r;
  }
  const flags = computeClinicalFlags(result);
  if (Object.keys(flags).length > 0) result.clinicalFlags = flags;
  const composite = computeCompositeMentalHealth(result);
  if (composite) result.compositeMentalHealth = composite;
  return result;
}

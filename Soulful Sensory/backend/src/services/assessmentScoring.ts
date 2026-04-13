/**
 * Scoring for standardized assessments.
 * Includes clinical flags, composite indices, and advanced algorithms.
 */

import { SPQ35_RESPONSE_SCORES } from '../config/spq35Assessments';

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

export interface AceResult {
  total: number;       // 0-10
  interpretation: 'low' | 'moderate' | 'high';
  interpretationText: string;
}

export interface Aq10Result {
  total: number;       // 0-10
  interpretation: string;
  interpretationText: string;
  suggestReferral: boolean;  // >= 6
}

export interface IsiResult {
  total: number;       // 0-28
  interpretation: string;
  interpretationText: string;
}

export interface Phq2Result {
  total: number;       // 0-6
  interpretation: string;
  interpretationText: string;
}

export interface Gad2Result {
  total: number;       // 0-6
  interpretation: string;
  interpretationText: string;
}

export interface CatqResult {
  total: number;       // 25-175
  compensation: number;
  masking: number;
  assimilation: number;
  interpretation: string;
  interpretationText: string;
}

export interface Raads14Result {
  total: number;       // 0-42
  interpretation: string;
  interpretationText: string;
  suggestReferral: boolean;  // >= 14
}

export interface Spsq10Result {
  total: number;       // 0-60
  interpretation: string;
  interpretationText: string;
}

export interface OverloadResult {
  total: number;       // 0-20
  interpretation: string;
  interpretationText: string;
}

export interface Spq35Result {
  total: number;       // 0-35 (ARC key sum; higher = more basic sensory sensitivity)
  interpretation: string;
  interpretationText: string;
}

export interface Gsq30Result {
  total: number;       // 0-120
  interpretation: string;
  interpretationText: string;
}

export interface AaspResult {
  total: number;       // 12-60
  interpretation: string;
  interpretationText: string;
}

export interface Spm2Result {
  total: number;       // 0-36
  interpretation: string;
  interpretationText: string;
}

export interface HspsResult {
  total: number;       // 12-84
  interpretation: string;
  interpretationText: string;
}

export interface InteroResult {
  total: number;       // 0-30
  interpretation: string;
  interpretationText: string;
}

export interface BurnoutResult {
  total: number;       // 0-30 (exhaustion+cynicism, efficacy reversed)
  interpretation: string;
  interpretationText: string;
}

export interface AsrsResult {
  total: number;       // 0-24 raw sum
  partACount: number;  // 0-6, count of items with Often/Very often
  suggestReferral: boolean;  // partACount >= 4
  interpretation: string;
  interpretationText: string;
}

export interface Tas20Result {
  total: number;       // 20-100
  interpretation: string;
  interpretationText: string;
}

export interface Ders16Result {
  total: number;       // 16-80
  interpretation: string;
  interpretationText: string;
}

export interface MinispinResult {
  total: number;       // 0-12
  suggestReferral: boolean;  // >= 6
  interpretation: string;
  interpretationText: string;
}

export interface AsqResult {
  total: number;       // 0-4 (count of yes)
  positiveScreen: boolean;  // any yes
  interpretation: string;
  interpretationText: string;
}

export interface SheehanResult {
  total: number;       // 0-30
  work: number;
  social: number;
  family: number;
  significantImpairment: boolean;  // any >= 5
  interpretation: string;
  interpretationText: string;
}

export interface DestResult {
  total: number;       // 0-100 average
  suggestReferral: boolean;  // >= 30
  interpretation: string;
  interpretationText: string;
}

export interface EpworthResult {
  total: number;       // 0-24
  interpretation: string;
  interpretationText: string;
}

export interface BpsResult {
  total: number;       // 8-56
  interpretation: string;
  interpretationText: string;
}

export interface Rrs10Result {
  total: number;       // 10-40
  interpretation: string;
  interpretationText: string;
}

export interface SwlsResult {
  total: number;       // 5-35
  interpretation: string;
  interpretationText: string;
}

export interface Dass21Result {
  depression: number;  // doubled subscale 0-42
  anxiety: number;
  stress: number;
  interpretation: string;
  interpretationText: string;
}

export interface ScoffResult {
  totalYes: number;
  positiveScreen: boolean;
  interpretation: string;
  interpretationText: string;
}

export interface AuditcResult {
  total: number;       // 0-12
  positiveScreen: boolean;
  interpretation: string;
  interpretationText: string;
}

export interface CageResult {
  totalYes: number;
  positiveScreen: boolean;
  interpretation: string;
  interpretationText: string;
}

export interface StopbangResult {
  total: number;       // 0-8
  highRisk: boolean;
  interpretation: string;
  interpretationText: string;
}

export interface Cesd20Result {
  total: number;
  elevated: boolean;
  interpretation: string;
  interpretationText: string;
}

export interface TipiResult {
  extraversion: number;
  agreeableness: number;
  conscientiousness: number;
  emotionalStability: number;
  openness: number;
  interpretation: string;
  interpretationText: string;
}

export interface PcPtsd5Result {
  traumaExposed: boolean;
  symptomSum: number | null;
  provisionalPtsd: boolean;
  interpretation: string;
  interpretationText: string;
}

export interface Audit10Result {
  total: number;
  zone: 'low' | 'hazardous' | 'harmful' | 'dependence';
  interpretation: string;
  interpretationText: string;
}

export interface Minpip20Result {
  extraversion: number;
  agreeableness: number;
  conscientiousness: number;
  neuroticism: number;
  openness: number;
  interpretation: string;
  interpretationText: string;
}

export interface Phq15Result {
  total: number;
  interpretation: 'lower' | 'moderate' | 'high';
  interpretationText: string;
}

export interface Pss10Result {
  total: number;
  interpretation: 'low' | 'moderate' | 'high';
  interpretationText: string;
}

export interface ClinicalFlags {
  suicideRisk?: boolean;      // PHQ-9 item 9 or ASQ positive
  highAce?: boolean;          // ACE >= 4
  combinedAnxietyDepression?: boolean;  // PHQ-9 and GAD-7 both elevated
  asqPositive?: boolean;      // ASQ any yes
  provisionalPtsdScreen?: boolean;   // PC-PTSD-5 provisional positive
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
  ace?: AceResult;
  aq10?: Aq10Result;
  isi?: IsiResult;
  phq2?: Phq2Result;
  gad2?: Gad2Result;
  catq?: CatqResult;
  raads14?: Raads14Result;
  spsq10?: Spsq10Result;
  overload?: OverloadResult;
  spq35?: Spq35Result;
  gsq30?: Gsq30Result;
  aasp?: AaspResult;
  spm2?: Spm2Result;
  hsps?: HspsResult;
  intero?: InteroResult;
  burnout?: BurnoutResult;
  asrs?: AsrsResult;
  tas20?: Tas20Result;
  ders16?: Ders16Result;
  minispin?: MinispinResult;
  asq?: AsqResult;
  sheehan?: SheehanResult;
  dest?: DestResult;
  epworth?: EpworthResult;
  bps?: BpsResult;
  rrs10?: Rrs10Result;
  swls?: SwlsResult;
  dass21?: Dass21Result;
  scoff?: ScoffResult;
  auditc?: AuditcResult;
  cage?: CageResult;
  stopbang?: StopbangResult;
  cesd20?: Cesd20Result;
  tipi?: TipiResult;
  pcptsd5?: PcPtsd5Result;
  audit10?: Audit10Result;
  minipip20?: Minpip20Result;
  phq15?: Phq15Result;
  pss10?: Pss10Result;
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

export function scoreAq10(responses: Record<string, number>): Aq10Result | null {
  // Q1,2,9,10: agree (2 or 3) = 1 point. Q3,4,5,6,7,8: disagree (0 or 1) = 1 point.
  const agreeItems = ['aq10_q1', 'aq10_q2', 'aq10_q9', 'aq10_q10'];
  const disagreeItems = ['aq10_q3', 'aq10_q4', 'aq10_q5', 'aq10_q6', 'aq10_q7', 'aq10_q8'];
  let total = 0;
  for (const id of agreeItems) {
    const v = responses[id];
    if (typeof v !== 'number' || v < 0 || v > 3) return null;
    if (v >= 2) total += 1;
  }
  for (const id of disagreeItems) {
    const v = responses[id];
    if (typeof v !== 'number' || v < 0 || v > 3) return null;
    if (v <= 1) total += 1;
  }
  const suggestReferral = total >= 6;
  let interpretationText = 'Below threshold.';
  if (suggestReferral) {
    interpretationText = 'Score ≥6 suggests referral for specialist autism assessment may be warranted (NICE guideline). Screening tool only; not diagnostic.';
  }
  return { total, interpretation: suggestReferral ? 'above_threshold' : 'below_threshold', interpretationText, suggestReferral };
}

export function scoreIsi(responses: Record<string, number>): IsiResult | null {
  const ids = ['isi_q1', 'isi_q2', 'isi_q3', 'isi_q4', 'isi_q5', 'isi_q6', 'isi_q7'];
  let total = 0;
  for (const id of ids) {
    const v = responses[id];
    if (typeof v !== 'number' || v < 0 || v > 4) return null;
    total += v;
  }
  let interpretation = 'No clinically significant insomnia.';
  if (total >= 22) interpretation = 'Clinical insomnia (severe).';
  else if (total >= 15) interpretation = 'Clinical insomnia (moderate).';
  else if (total >= 8) interpretation = 'Subthreshold insomnia.';
  return { total, interpretation: total >= 15 ? 'clinical' : total >= 8 ? 'subthreshold' : 'none', interpretationText: interpretation };
}

export function scorePhq2(responses: Record<string, number>): Phq2Result | null {
  const v1 = responses['phq2_q1'], v2 = responses['phq2_q2'];
  if (typeof v1 !== 'number' || v1 < 0 || v1 > 3 || typeof v2 !== 'number' || v2 < 0 || v2 > 3) return null;
  const total = v1 + v2;
  const suggestFollowUp = total >= 3;
  return { total, interpretation: suggestFollowUp ? 'positive' : 'negative', interpretationText: suggestFollowUp ? 'PHQ-2 ≥3 suggests follow-up with full PHQ-9.' : 'Below threshold.' };
}

export function scoreGad2(responses: Record<string, number>): Gad2Result | null {
  const v1 = responses['gad2_q1'], v2 = responses['gad2_q2'];
  if (typeof v1 !== 'number' || v1 < 0 || v1 > 3 || typeof v2 !== 'number' || v2 < 0 || v2 > 3) return null;
  const total = v1 + v2;
  const suggestFollowUp = total >= 3;
  return { total, interpretation: suggestFollowUp ? 'positive' : 'negative', interpretationText: suggestFollowUp ? 'GAD-2 ≥3 suggests follow-up with full GAD-7.' : 'Below threshold.' };
}

export function scoreCatq(responses: Record<string, number>): CatqResult | null {
  const reverseItems = ['catq_q3', 'catq_q12', 'catq_q19', 'catq_q22', 'catq_q24'];
  const compensationIds = ['catq_q1', 'catq_q4', 'catq_q5', 'catq_q8', 'catq_q11', 'catq_q14', 'catq_q17', 'catq_q20', 'catq_q23'];
  const maskingIds = ['catq_q2', 'catq_q6', 'catq_q9', 'catq_q12', 'catq_q15', 'catq_q18', 'catq_q21', 'catq_q24'];
  const assimilationIds = ['catq_q3', 'catq_q7', 'catq_q10', 'catq_q13', 'catq_q16', 'catq_q19', 'catq_q22', 'catq_q25'];
  let total = 0, compensation = 0, masking = 0, assimilation = 0;
  for (let i = 1; i <= 25; i++) {
    const id = `catq_q${i}`;
    const v = responses[id];
    if (typeof v !== 'number' || v < 1 || v > 7) return null;
    const score = reverseItems.includes(id) ? 8 - v : v;
    total += score;
    if (compensationIds.includes(id)) compensation += reverseItems.includes(id) ? 8 - v : v;
    if (maskingIds.includes(id)) masking += reverseItems.includes(id) ? 8 - v : v;
    if (assimilationIds.includes(id)) assimilation += reverseItems.includes(id) ? 8 - v : v;
  }
  const suggestCamouflaging = total >= 100;
  return { total, compensation, masking, assimilation, interpretation: suggestCamouflaging ? 'elevated' : 'typical', interpretationText: suggestCamouflaging ? 'Score ≥100 suggests significant camouflaging. Complements AQ-10; high camouflaging may lower other autism scores.' : 'Typical range.' };
}

export function scoreRaads14(responses: Record<string, number>): Raads14Result | null {
  const reverseItem = 'raads14_q6'; // "I can chat and make small talk" - Never true = high score
  let total = 0;
  for (let i = 1; i <= 14; i++) {
    const id = `raads14_q${i}`;
    const v = responses[id];
    if (typeof v !== 'number' || v < 0 || v > 3) return null;
    total += id === reverseItem ? (3 - v) : v;
  }
  const suggestReferral = total >= 14;
  return { total, interpretation: suggestReferral ? 'above_threshold' : 'below_threshold', interpretationText: suggestReferral ? 'RAADS-14 ≥14 suggests referral for autism assessment. 97% sensitivity.' : 'Below threshold.', suggestReferral };
}

export function scoreSpsq10(responses: Record<string, number>): Spsq10Result | null {
  const ids = ['spsq10_q1', 'spsq10_q2', 'spsq10_q3', 'spsq10_q4', 'spsq10_q5', 'spsq10_q6', 'spsq10_q7', 'spsq10_q8', 'spsq10_q9', 'spsq10_q10'];
  let total = 0;
  for (const id of ids) {
    const v = responses[id];
    if (typeof v !== 'number' || v < 0 || v > 6) return null;
    total += v;
  }
  const highSensitivity = total >= 36;
  return { total, interpretation: highSensitivity ? 'high' : 'moderate', interpretationText: highSensitivity ? 'Elevated sensory processing sensitivity.' : 'Moderate sensory sensitivity.' };
}

export function scoreOverload(responses: Record<string, number>): OverloadResult | null {
  const ids = ['overload_q1', 'overload_q2', 'overload_q3', 'overload_q4', 'overload_q5'];
  let total = 0;
  for (const id of ids) {
    const v = responses[id];
    if (typeof v !== 'number' || v < 0 || v > 4) return null;
    total += v;
  }
  const elevated = total >= 12;
  return { total, interpretation: elevated ? 'elevated' : 'moderate', interpretationText: elevated ? 'Frequent sensory overload reported. Consider environmental modifications and recovery strategies.' : 'Moderate sensory overload.' };
}

export function scoreSpq35(responses: Record<string, number>): Spq35Result | null {
  let total = 0;
  for (let i = 0; i < 35; i++) {
    const v = responses[`spq35_q${i + 1}`];
    if (typeof v !== 'number' || v < 0 || v > 3) return null;
    total += SPQ35_RESPONSE_SCORES[i][v];
  }
  let interpretation: Spq35Result['interpretation'];
  let interpretationText: string;
  if (total >= 25) {
    interpretation = 'elevated';
    interpretationText = 'Elevated SPQ-35 score — more self-reported basic sensory sensitivity (detection/discrimination). Complements overload and sensory-profile measures; not a substitute for clinical assessment.';
  } else if (total >= 17) {
    interpretation = 'moderate';
    interpretationText = 'Mid-range SPQ-35 score.';
  } else {
    interpretation = 'lower';
    interpretationText = 'Lower SPQ-35 score — fewer sensitivity-indicative responses on this perception-focused form.';
  }
  return { total, interpretation, interpretationText };
}

export function scoreGsq30(responses: Record<string, number>): Gsq30Result | null {
  let total = 0;
  for (let i = 1; i <= 30; i++) {
    const v = responses[`gsq30_q${i}`];
    if (typeof v !== 'number' || v < 0 || v > 4) return null;
    total += v;
  }
  let interpretation = 'lower';
  let interpretationText = 'Lower sensory reactivity burden on GSQ-30.';
  if (total >= 90) {
    interpretation = 'very_high';
    interpretationText = 'Very high sensory reactivity burden (GSQ-30). Consider intensive sensory-environment planning and recovery pacing.';
  } else if (total >= 60) {
    interpretation = 'high';
    interpretationText = 'High sensory reactivity burden (GSQ-30). Sensory load management is likely clinically relevant.';
  } else if (total >= 30) {
    interpretation = 'moderate';
    interpretationText = 'Moderate sensory reactivity burden (GSQ-30).';
  }
  return { total, interpretation, interpretationText };
}

export function scoreAasp(responses: Record<string, number>): AaspResult | null {
  let total = 0;
  for (let i = 1; i <= 12; i++) {
    const v = responses[`aasp_q${i}`];
    if (typeof v !== 'number' || v < 1 || v > 5) return null;
    total += v;
  }
  let interpretation = 'lower';
  let interpretationText = 'Lower sensory pattern burden on AASP-style screener.';
  if (total >= 48) {
    interpretation = 'high';
    interpretationText = 'High sensory pattern burden (AASP-style). Quadrant-informed sensory accommodations may help.';
  } else if (total >= 36) {
    interpretation = 'moderate';
    interpretationText = 'Moderate sensory pattern burden (AASP-style).';
  }
  return { total, interpretation, interpretationText };
}

export function scoreSpm2(responses: Record<string, number>): Spm2Result | null {
  let total = 0;
  for (let i = 1; i <= 12; i++) {
    const v = responses[`spm2_q${i}`];
    if (typeof v !== 'number' || v < 0 || v > 3) return null;
    total += v;
  }
  let interpretation = 'lower';
  let interpretationText = 'Lower functional sensory impact on SPM-2-style screener.';
  if (total >= 24) {
    interpretation = 'high';
    interpretationText = 'High functional sensory impact (SPM-2-style). Consider environmental adaptation and participation supports.';
  } else if (total >= 14) {
    interpretation = 'moderate';
    interpretationText = 'Moderate functional sensory impact (SPM-2-style).';
  }
  return { total, interpretation, interpretationText };
}

export function scoreHsps(responses: Record<string, number>): HspsResult | null {
  let total = 0;
  for (let i = 1; i <= 12; i++) {
    const v = responses[`hsps_q${i}`];
    if (typeof v !== 'number' || v < 1 || v > 7) return null;
    total += v;
  }
  let interpretation = 'lower';
  let interpretationText = 'Lower trait sensitivity on HSPS brief profile.';
  if (total >= 63) {
    interpretation = 'high';
    interpretationText = 'High trait sensitivity on HSPS profile. Consider pacing, boundary setting, and recovery-oriented planning.';
  } else if (total >= 42) {
    interpretation = 'moderate';
    interpretationText = 'Moderate trait sensitivity on HSPS profile.';
  }
  return { total, interpretation, interpretationText };
}

export function scoreIntero(responses: Record<string, number>): InteroResult | null {
  const ids = ['intero_q1', 'intero_q2', 'intero_q3', 'intero_q4', 'intero_q5', 'intero_q6'];
  let total = 0;
  for (const id of ids) {
    const v = responses[id];
    if (typeof v !== 'number' || v < 0 || v > 5) return null;
    total += v;
  }
  const highAwareness = total >= 20;
  return { total, interpretation: highAwareness ? 'high' : 'moderate', interpretationText: highAwareness ? 'Good interoceptive awareness.' : 'Moderate body awareness.' };
}

export function scoreBurnout(responses: Record<string, number>): BurnoutResult | null {
  const ids = ['burnout_q1', 'burnout_q2', 'burnout_q3', 'burnout_q4', 'burnout_q5'];
  let total = 0;
  for (let i = 0; i < ids.length; i++) {
    const v = responses[ids[i]];
    if (typeof v !== 'number' || v < 0 || v > 6) return null;
    total += i < 4 ? v : (6 - v); // item 5 (efficacy) reversed
  }
  const elevated = total >= 18;
  return { total, interpretation: elevated ? 'elevated' : 'moderate', interpretationText: elevated ? 'Elevated burnout indicators. Consider stress management and boundaries.' : 'Moderate burnout indicators.' };
}

export function scoreAsrs(responses: Record<string, number>): AsrsResult | null {
  const ids = ['asrs_q1', 'asrs_q2', 'asrs_q3', 'asrs_q4', 'asrs_q5', 'asrs_q6'];
  let total = 0;
  let partACount = 0;
  for (const id of ids) {
    const v = responses[id];
    if (typeof v !== 'number' || v < 0 || v > 4) return null;
    total += v;
    if (v >= 3) partACount++; // Often or Very often
  }
  const suggestReferral = partACount >= 4;
  return {
    total,
    partACount,
    suggestReferral,
    interpretation: suggestReferral ? 'above_threshold' : 'below_threshold',
    interpretationText: suggestReferral ? 'ASRS Part A ≥4 items in Often/Very often — consider ADHD assessment.' : 'Below ADHD screening threshold.',
  };
}

export function scoreTas20(responses: Record<string, number>): Tas20Result | null {
  const reverseItems = ['tas20_q4', 'tas20_q5', 'tas20_q10', 'tas20_q18', 'tas20_q19'];
  let total = 0;
  for (let i = 1; i <= 20; i++) {
    const id = `tas20_q${i}`;
    const v = responses[id];
    if (typeof v !== 'number' || v < 1 || v > 5) return null;
    total += reverseItems.includes(id) ? (6 - v) : v;
  }
  const highAlexithymia = total >= 61;
  return {
    total,
    interpretation: highAlexithymia ? 'high' : 'moderate',
    interpretationText: highAlexithymia ? 'Elevated alexithymia (≥61). Difficulty identifying/describing emotions. May affect interoception work.' : 'Typical range.',
  };
}

export function scoreDers16(responses: Record<string, number>): Ders16Result | null {
  const reverseItem = 'ders16_q10';
  const ids = ['ders16_q1', 'ders16_q2', 'ders16_q3', 'ders16_q4', 'ders16_q5', 'ders16_q6', 'ders16_q7', 'ders16_q8', 'ders16_q9', 'ders16_q10', 'ders16_q11', 'ders16_q12', 'ders16_q13', 'ders16_q14', 'ders16_q15', 'ders16_q16'];
  let total = 0;
  for (const id of ids) {
    const v = responses[id];
    if (typeof v !== 'number' || v < 1 || v > 5) return null;
    total += id === reverseItem ? (6 - v) : v;
  }
  const elevated = total >= 48;
  return {
    total,
    interpretation: elevated ? 'elevated' : 'moderate',
    interpretationText: elevated ? 'Elevated difficulties in emotion regulation. Consider DBT or emotion regulation skills.' : 'Moderate emotion regulation.',
  };
}

export function scoreMinispin(responses: Record<string, number>): MinispinResult | null {
  const ids = ['minispin_q1', 'minispin_q2', 'minispin_q3'];
  let total = 0;
  for (const id of ids) {
    const v = responses[id];
    if (typeof v !== 'number' || v < 0 || v > 4) return null;
    total += v;
  }
  const suggestReferral = total >= 6;
  return {
    total,
    suggestReferral,
    interpretation: suggestReferral ? 'above_threshold' : 'below_threshold',
    interpretationText: suggestReferral ? 'Mini-SPIN ≥6 suggests possible social anxiety disorder.' : 'Below threshold.',
  };
}

export function scoreAsq(responses: Record<string, number>): AsqResult | null {
  const ids = ['asq_q1', 'asq_q2', 'asq_q3', 'asq_q4'];
  let total = 0;
  for (const id of ids) {
    const v = responses[id];
    if (typeof v !== 'number' || v < 0 || v > 1) return null;
    total += v;
  }
  const positiveScreen = total > 0;
  return {
    total,
    positiveScreen,
    interpretation: positiveScreen ? 'positive' : 'negative',
    interpretationText: positiveScreen ? 'ASQ positive — immediate suicide risk assessment required.' : 'Negative screen.',
  };
}

export function scoreSheehan(responses: Record<string, number>): SheehanResult | null {
  const work = responses['sheehan_q1'];
  const social = responses['sheehan_q2'];
  const family = responses['sheehan_q3'];
  if (typeof work !== 'number' || work < 0 || work > 10 || typeof social !== 'number' || social < 0 || social > 10 || typeof family !== 'number' || family < 0 || family > 10) return null;
  const total = work + social + family;
  const significantImpairment = work >= 5 || social >= 5 || family >= 5;
  return {
    total,
    work,
    social,
    family,
    significantImpairment,
    interpretation: significantImpairment ? 'significant' : 'minimal',
    interpretationText: significantImpairment ? 'Significant functional impairment in one or more domains (≥5).' : 'Minimal functional impairment.',
  };
}

export function scoreDest(responses: Record<string, number>): DestResult | null {
  const ids = ['dest_q1', 'dest_q2', 'dest_q3', 'dest_q4', 'dest_q5', 'dest_q6', 'dest_q7', 'dest_q8'];
  let sum = 0;
  for (const id of ids) {
    const v = responses[id];
    if (typeof v !== 'number' || v < 0 || v > 10) return null;
    sum += v * 10; // 0-10 stored -> 0-100%
  }
  const total = Math.round(sum / ids.length);
  const suggestReferral = total >= 30;
  return {
    total,
    suggestReferral,
    interpretation: suggestReferral ? 'elevated' : 'typical',
    interpretationText: suggestReferral ? 'DES-T ≥30 suggests possible pathological dissociation. Trauma-informed assessment recommended.' : 'Typical range.',
  };
}

export function scoreEpworth(responses: Record<string, number>): EpworthResult | null {
  const ids = ['epworth_q1', 'epworth_q2', 'epworth_q3', 'epworth_q4', 'epworth_q5', 'epworth_q6', 'epworth_q7', 'epworth_q8'];
  let total = 0;
  for (const id of ids) {
    const v = responses[id];
    if (typeof v !== 'number' || v < 0 || v > 3) return null;
    total += v;
  }
  let interpretation = 'Normal daytime sleepiness.';
  if (total >= 18) interpretation = 'Severe daytime sleepiness.';
  else if (total >= 15) interpretation = 'Moderate daytime sleepiness.';
  else if (total >= 11) interpretation = 'Mild daytime sleepiness.';
  return { total, interpretation: total >= 11 ? 'elevated' : 'normal', interpretationText: interpretation };
}

export function scoreBps(responses: Record<string, number>): BpsResult | null {
  const ids = ['bps_q1', 'bps_q2', 'bps_q3', 'bps_q4', 'bps_q5', 'bps_q6', 'bps_q7', 'bps_q8'];
  let total = 0;
  for (const id of ids) {
    const v = responses[id];
    if (typeof v !== 'number' || v < 1 || v > 7) return null;
    total += v;
  }
  const elevated = total >= 40;
  return {
    total,
    interpretation: elevated ? 'elevated' : 'moderate',
    interpretationText: elevated ? 'Elevated perfectionism. May contribute to anxiety, burnout.' : 'Moderate perfectionism.',
  };
}

export function scoreRrs10(responses: Record<string, number>): Rrs10Result | null {
  const ids = ['rrs10_q1', 'rrs10_q2', 'rrs10_q3', 'rrs10_q4', 'rrs10_q5', 'rrs10_q6', 'rrs10_q7', 'rrs10_q8', 'rrs10_q9', 'rrs10_q10'];
  let total = 0;
  for (const id of ids) {
    const v = responses[id];
    if (typeof v !== 'number' || v < 1 || v > 4) return null;
    total += v;
  }
  const elevated = total >= 25;
  return {
    total,
    interpretation: elevated ? 'elevated' : 'moderate',
    interpretationText: elevated ? 'Elevated rumination. May contribute to depression/anxiety. Consider cognitive interventions.' : 'Moderate rumination.',
  };
}

export function scoreSwls(responses: Record<string, number>): SwlsResult | null {
  const ids = ['swls_q1', 'swls_q2', 'swls_q3', 'swls_q4', 'swls_q5'];
  let total = 0;
  for (const id of ids) {
    const v = responses[id];
    if (typeof v !== 'number' || v < 1 || v > 7) return null;
    total += v;
  }
  let interpretation = 'average';
  let interpretationText = 'Average life satisfaction.';
  if (total >= 31) {
    interpretation = 'high';
    interpretationText = 'High life satisfaction.';
  } else if (total <= 14) {
    interpretation = 'low';
    interpretationText = 'Low life satisfaction. Consider follow-up around goals and mood.';
  }
  return { total, interpretation, interpretationText };
}

export function scoreDass21(responses: Record<string, number>): Dass21Result | null {
  const dItems = [3, 5, 10, 13, 16, 17, 21];
  const aItems = [2, 4, 7, 9, 15, 19, 20];
  const sItems = [1, 6, 8, 11, 12, 14, 18];
  let dSum = 0;
  let aSum = 0;
  let sSum = 0;
  for (const n of dItems) {
    const v = responses[`dass21_q${n}`];
    if (typeof v !== 'number' || v < 0 || v > 3) return null;
    dSum += v;
  }
  for (const n of aItems) {
    const v = responses[`dass21_q${n}`];
    if (typeof v !== 'number' || v < 0 || v > 3) return null;
    aSum += v;
  }
  for (const n of sItems) {
    const v = responses[`dass21_q${n}`];
    if (typeof v !== 'number' || v < 0 || v > 3) return null;
    sSum += v;
  }
  const depression = dSum * 2;
  const anxiety = aSum * 2;
  const stress = sSum * 2;
  const parts: string[] = [];
  if (depression >= 14) parts.push(`depression ${depression}/42 (moderate+)`);
  if (anxiety >= 10) parts.push(`anxiety ${anxiety}/42 (moderate+)`);
  if (stress >= 19) parts.push(`stress ${stress}/42 (moderate+)`);
  const interpretationText =
    parts.length > 0
      ? `Elevated: ${parts.join('; ')}. Scores are DASS-21 doubled subscales.`
      : 'Subscale scores broadly within lower ranges. Screening only.';
  return {
    depression,
    anxiety,
    stress,
    interpretation: parts.length > 0 ? 'elevated' : 'lower',
    interpretationText,
  };
}

export function scoreScoff(responses: Record<string, number>): ScoffResult | null {
  let totalYes = 0;
  for (let i = 1; i <= 5; i++) {
    const v = responses[`scoff_q${i}`];
    if (typeof v !== 'number' || v < 0 || v > 1) return null;
    if (v === 1) totalYes += 1;
  }
  const positiveScreen = totalYes >= 2;
  return {
    totalYes,
    positiveScreen,
    interpretation: positiveScreen ? 'positive' : 'negative',
    interpretationText: positiveScreen
      ? 'SCOFF ≥2: possible eating disorder — further assessment recommended.'
      : 'Below SCOFF threshold.',
  };
}

export function scoreAuditc(responses: Record<string, number>): AuditcResult | null {
  const a = responses['auditc_q1'];
  const b = responses['auditc_q2'];
  const c = responses['auditc_q3'];
  if (typeof a !== 'number' || a < 0 || a > 4) return null;
  if (typeof b !== 'number' || b < 0 || b > 4) return null;
  if (typeof c !== 'number' || c < 0 || c > 4) return null;
  const total = a + b + c;
  const positiveScreen = total >= 4;
  return {
    total,
    positiveScreen,
    interpretation: positiveScreen ? 'positive' : 'negative',
    interpretationText: positiveScreen
      ? 'AUDIT-C ≥4 (men) threshold exceeded — use sex-specific cutoffs in practice (women often ≥3). Further alcohol assessment suggested.'
      : 'Below common AUDIT-C cutoff (using ≥4).',
  };
}

export function scoreCage(responses: Record<string, number>): CageResult | null {
  let totalYes = 0;
  for (let i = 1; i <= 4; i++) {
    const v = responses[`cage_q${i}`];
    if (typeof v !== 'number' || v < 0 || v > 1) return null;
    if (v === 1) totalYes += 1;
  }
  const positiveScreen = totalYes >= 2;
  return {
    totalYes,
    positiveScreen,
    interpretation: positiveScreen ? 'positive' : 'negative',
    interpretationText: positiveScreen ? 'CAGE ≥2: possible alcohol use disorder — follow-up recommended.' : 'Below CAGE threshold.',
  };
}

export function scoreStopbang(responses: Record<string, number>): StopbangResult | null {
  let total = 0;
  for (let i = 1; i <= 8; i++) {
    const v = responses[`stopbang_q${i}`];
    if (typeof v !== 'number' || v < 0 || v > 1) return null;
    total += v;
  }
  const highRisk = total >= 5;
  return {
    total,
    highRisk,
    interpretation: highRisk ? 'high_risk' : 'lower',
    interpretationText: highRisk
      ? 'STOP-BANG ≥5: high risk for obstructive sleep apnea — consider sleep study / clinical review.'
      : 'Lower STOP-BANG score; apnea risk not excluded.',
  };
}

export function scoreCesd20(responses: Record<string, number>): Cesd20Result | null {
  const reverseIds = new Set(['cesd20_q4', 'cesd20_q8', 'cesd20_q12', 'cesd20_q16']);
  let total = 0;
  for (let i = 1; i <= 20; i++) {
    const id = `cesd20_q${i}`;
    const v = responses[id];
    if (typeof v !== 'number' || v < 0 || v > 3) return null;
    total += reverseIds.has(id) ? 3 - v : v;
  }
  const elevated = total >= 16;
  return {
    total,
    elevated,
    interpretation: elevated ? 'elevated' : 'lower',
    interpretationText: elevated
      ? 'CES-D ≥16 suggests clinically significant depressive symptoms — follow-up recommended.'
      : 'Below common CES-D screening threshold.',
  };
}

export function scoreTipi(responses: Record<string, number>): TipiResult | null {
  for (let i = 1; i <= 10; i++) {
    const v = responses[`tipi_q${i}`];
    if (typeof v !== 'number' || v < 1 || v > 7) return null;
  }
  const q = (n: number) => responses[`tipi_q${n}`] as number;
  const extraversion = (q(1) + (8 - q(6))) / 2;
  const agreeableness = ((8 - q(2)) + q(7)) / 2;
  const conscientiousness = (q(3) + (8 - q(8))) / 2;
  const emotionalStability = ((8 - q(4)) + q(9)) / 2;
  const openness = (q(5) + (8 - q(10))) / 2;
  return {
    extraversion,
    agreeableness,
    conscientiousness,
    emotionalStability,
    openness,
    interpretation: 'profile',
    interpretationText: `TIPI (1–7): Extraversion ${extraversion.toFixed(1)}, Agreeableness ${agreeableness.toFixed(1)}, Conscientiousness ${conscientiousness.toFixed(1)}, Emotional stability ${emotionalStability.toFixed(1)}, Openness ${openness.toFixed(1)}. Brief measure; not for clinical diagnosis.`,
  };
}

export function scorePcPtsd5(responses: Record<string, number>): PcPtsd5Result | null {
  const gate = responses['pcptsd5_q0'];
  if (typeof gate !== 'number' || gate < 0 || gate > 1) return null;
  for (let i = 1; i <= 5; i++) {
    const v = responses[`pcptsd5_q${i}`];
    if (typeof v !== 'number' || v < 0 || v > 4) return null;
  }
  if (gate === 0) {
    return {
      traumaExposed: false,
      symptomSum: null,
      provisionalPtsd: false,
      interpretation: 'not_applicable',
      interpretationText: 'No qualifying trauma endorsed — PC-PTSD-5 symptom score not interpreted.',
    };
  }
  let symptomSum = 0;
  for (let i = 1; i <= 5; i++) symptomSum += responses[`pcptsd5_q${i}`] as number;
  const provisionalPtsd = symptomSum >= 4;
  return {
    traumaExposed: true,
    symptomSum,
    provisionalPtsd,
    interpretation: provisionalPtsd ? 'provisional_positive' : 'negative',
    interpretationText: provisionalPtsd
      ? 'PC-PTSD-5: provisional positive screen (trauma + symptom sum ≥4) — consider PTSD assessment.'
      : 'Below PC-PTSD-5 provisional threshold.',
  };
}

export function scoreAudit10(responses: Record<string, number>): Audit10Result | null {
  let total = 0;
  for (let i = 1; i <= 8; i++) {
    const v = responses[`audit10_q${i}`];
    if (typeof v !== 'number' || v < 0 || v > 4) return null;
    total += v;
  }
  for (const i of [9, 10] as const) {
    const v = responses[`audit10_q${i}`];
    if (typeof v !== 'number' || v < 0 || v > 2) return null;
    total += v * 2;
  }
  let zone: Audit10Result['zone'] = 'low';
  let interpretationText = 'AUDIT score suggests low-risk drinking.';
  if (total >= 20) {
    zone = 'dependence';
    interpretationText = 'AUDIT ≥20 suggests possible dependence — comprehensive assessment recommended.';
  } else if (total >= 16) {
    zone = 'harmful';
    interpretationText = 'AUDIT 16–19 suggests harmful/hazardous pattern — intervention warranted.';
  } else if (total >= 8) {
    zone = 'hazardous';
    interpretationText = 'AUDIT 8–15 suggests hazardous drinking — brief intervention or further assessment.';
  }
  return { total, zone, interpretation: zone, interpretationText };
}

const MINIPIP20_REVERSE = new Set([6, 7, 8, 9, 10, 15, 16, 17, 18, 19]);

export function scoreMinipip20(responses: Record<string, number>): Minpip20Result | null {
  const scored: number[] = [];
  for (let i = 1; i <= 20; i++) {
    const v = responses[`minipip20_q${i}`];
    if (typeof v !== 'number' || v < 1 || v > 5) return null;
    scored[i] = MINIPIP20_REVERSE.has(i) ? 6 - v : v;
  }
  const mean4 = (a: number, b: number, c: number, d: number) => (scored[a] + scored[b] + scored[c] + scored[d]) / 4;
  const extraversion = mean4(1, 6, 11, 16);
  const agreeableness = mean4(2, 7, 12, 17);
  const conscientiousness = mean4(3, 8, 13, 18);
  const neuroticism = mean4(4, 9, 14, 19);
  const openness = mean4(5, 10, 15, 20);
  return {
    extraversion,
    agreeableness,
    conscientiousness,
    neuroticism,
    openness,
    interpretation: 'profile',
    interpretationText: `Mini-IPIP (1–5 means): Extraversion ${extraversion.toFixed(2)}, Agreeableness ${agreeableness.toFixed(2)}, Conscientiousness ${conscientiousness.toFixed(2)}, Neuroticism ${neuroticism.toFixed(2)}, Openness ${openness.toFixed(2)}. Descriptive only.`,
  };
}

export function scorePhq15(responses: Record<string, number>): Phq15Result | null {
  let total = 0;
  for (let i = 1; i <= 15; i++) {
    const v = responses[`phq15_q${i}`];
    if (typeof v !== 'number' || v < 0 || v > 2) return null;
    total += v;
  }
  let interpretation: Phq15Result['interpretation'] = 'lower';
  let interpretationText = 'PHQ-15 below common moderate somatic severity cutoff.';
  if (total >= 15) {
    interpretation = 'high';
    interpretationText = 'PHQ-15 ≥15 suggests high somatic symptom severity — clinical follow-up recommended.';
  } else if (total >= 10) {
    interpretation = 'moderate';
    interpretationText = 'PHQ-15 ≥10 suggests moderate somatic symptom burden — consider further assessment.';
  }
  return { total, interpretation, interpretationText };
}

export function scorePss10(responses: Record<string, number>): Pss10Result | null {
  const reverse = new Set([4, 5, 7, 8]);
  let total = 0;
  for (let i = 1; i <= 10; i++) {
    const v = responses[`pss10_q${i}`];
    if (typeof v !== 'number' || v < 0 || v > 4) return null;
    total += reverse.has(i) ? 4 - v : v;
  }
  let interpretation: Pss10Result['interpretation'] = 'low';
  let interpretationText = 'PSS-10 suggests lower perceived stress.';
  if (total >= 27) {
    interpretation = 'high';
    interpretationText = 'PSS-10 ≥27 suggests high perceived stress.';
  } else if (total >= 14) {
    interpretation = 'moderate';
    interpretationText = 'PSS-10 14–26 suggests moderate perceived stress.';
  }
  return { total, interpretation, interpretationText };
}

export function computeClinicalFlags(scores: AdditionalScores): ClinicalFlags {
  const flags: ClinicalFlags = {};
  if (scores.phq9?.clinicalFlags?.some((f) => f.includes('suicidal'))) flags.suicideRisk = true;
  if (scores.asq?.positiveScreen) {
    flags.suicideRisk = true;
    flags.asqPositive = true;
  }
  if (scores.ace && scores.ace.total >= 4) flags.highAce = true;
  if (scores.phq9 && scores.gad7 && scores.phq9.total >= 10 && scores.gad7.total >= 10) {
    flags.combinedAnxietyDepression = true;
  }
  if (scores.pcptsd5?.provisionalPtsd) flags.provisionalPtsdScreen = true;
  return flags;
}

const CATEGORY_LABELS: Record<string, string> = {
  VISUAL: 'Visual',
  AUDITORY: 'Auditory',
  TACTILE: 'Tactile',
  PROPRIOCEPTIVE: 'Proprioceptive',
  VESTIBULAR: 'Vestibular',
  OLFACTORY: 'Olfactory',
  GUSTATORY: 'Gustatory',
  COMBINED_SENSORY_INPUT: 'Combined sensory input',
};

export function computeSensoryMentalHealthCorrelation(
  sensoryQuadrants: SensoryQuadrantScores | undefined,
  scores: AdditionalScores,
  categories?: Record<string, { seekingNormalized: number; avoidanceNormalized: number; interpretation: string }>
): SensoryMentalHealthCorrelation | null {
  if (!sensoryQuadrants) return null;
  const insights: string[] = [];
  const d = sensoryQuadrants.dominantQuadrant;

  // --- Quadrant-level correlations ---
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
  if (scores.ace && scores.ace.total >= 4) {
    if (d === 'sensorySensitivity' || d === 'sensationAvoiding') {
      insights.push('High ACE score with sensory sensitivity suggests trauma-informed, sensory-aware care.');
    }
  }
  if (scores.cdrisc10 && scores.cdrisc10.total < 24 && (d === 'sensationSeeking' || d === 'lowRegistration')) {
    insights.push('Lower resilience with sensation seeking/low registration may benefit from structured sensory regulation strategies.');
  }
  if (scores.aq10?.suggestReferral && (d === 'sensorySensitivity' || d === 'sensationAvoiding')) {
    insights.push('AQ-10 above threshold with sensory sensitivity/avoiding aligns with common autism–sensory overlap; consider autism-informed sensory support.');
  }

  // --- Per-category correlations ---
  if (categories) {
    const highAvoidance = (cat: string) => (categories[cat]?.avoidanceNormalized ?? 0) >= 70;
    const highSeeking = (cat: string) => (categories[cat]?.seekingNormalized ?? 0) >= 70;

    if (scores.gad7 && scores.gad7.total >= 10) {
      if (highAvoidance('AUDITORY')) {
        insights.push('High auditory avoidance with elevated anxiety may suggest sound sensitivity contributing to anxiety; consider noise-reduction strategies.');
      }
      if (highAvoidance('VESTIBULAR')) {
        insights.push('Vestibular sensitivity with anxiety may indicate movement-related stress; gradual exposure to movement activities could help.');
      }
    }
    if (scores.pss4 && scores.pss4.total >= 10) {
      const avoidantCats = Object.entries(categories).filter(([, c]) => c.avoidanceNormalized >= 70).map(([k]) => CATEGORY_LABELS[k] || k);
      if (avoidantCats.length >= 2) {
        insights.push(`High stress with avoidance in ${avoidantCats.slice(0, 3).join(', ')} may indicate sensory overload as a stress driver.`);
      }
    }
    if (scores.phq9 && scores.phq9.total >= 10) {
      if (highAvoidance('TACTILE') || highAvoidance('OLFACTORY')) {
        insights.push('Tactile or olfactory avoidance with depression may benefit from gentle, predictable sensory input.');
      }
    }
    if (scores.cdrisc10 && scores.cdrisc10.total < 24) {
      if (highSeeking('PROPRIOCEPTIVE') || highSeeking('TACTILE')) {
        insights.push('High proprioceptive/tactile seeking with lower resilience may benefit from structured heavy work or deep pressure activities.');
      }
    }
  }

  // --- Cross-assessment pattern detection ---
  const as = scores as AdditionalScores;
  if (as.aq10?.suggestReferral && (d === 'sensorySensitivity' || d === 'sensationAvoiding') && as.gad7 && as.gad7.total >= 10) {
    insights.push('AQ-10 + sensory + anxiety → autism-informed anxiety support may be beneficial.');
  }
  if (as.cdrisc10 && as.cdrisc10.total < 24 && categories) {
    const avoidCount = Object.values(categories).filter((c) => c.avoidanceNormalized >= 70).length;
    if (avoidCount >= 2) {
      insights.push('Low resilience + high avoidance in multiple categories → gradual exposure with safety focus recommended.');
    }
  }
  if (as.isi && as.isi.total >= 15 && (d === 'sensorySensitivity' || d === 'sensationAvoiding')) {
    insights.push('Poor sleep with sensory sensitivity may benefit from sleep hygiene plus sensory wind-down routines.');
  }
  if (as.overload && as.overload.total >= 12 && as.isi && as.isi.total >= 8) {
    insights.push('Sensory overload with sleep disturbance suggests addressing sensory environment before bed.');
  }
  if (as.spq35 && as.spq35.total >= 25 && as.isi && as.isi.total >= 8) {
    insights.push('High basic sensory sensitivity (SPQ-35) with sleep disturbance may warrant a calmer evening sensory environment.');
  }
  if (as.gsq30 && as.gsq30.total >= 60 && as.overload && as.overload.total >= 12) {
    insights.push('GSQ-30 and overload scores align on elevated reactivity; prioritize trigger mapping and structured recovery blocks.');
  }
  if (as.spm2 && as.spm2.total >= 24 && as.sheehan && as.sheehan.significantImpairment) {
    insights.push('High functional sensory burden with Sheehan impairment suggests participation-focused accommodations at home/work/school.');
  }
  if (as.hsps && as.hsps.total >= 63 && as.gad7 && as.gad7.total >= 10) {
    insights.push('High trait sensitivity with elevated anxiety may benefit from pacing, predictability, and arousal-lowering routines.');
  }
  if (as.asrs?.suggestReferral && (d === 'sensationSeeking' || d === 'lowRegistration')) {
    insights.push('ASRS positive with sensation seeking/low registration — ADHD and sensory overlap common; consider combined assessment.');
  }
  if (as.ders16 && (as.ders16 as { total: number }).total >= 48 && (d === 'sensorySensitivity' || d === 'sensationAvoiding')) {
    insights.push('Elevated emotion regulation difficulties with sensory sensitivity — DBT skills and sensory regulation may complement each other.');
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
  if (assessments.includes('ace') && standardizedResponses.ace) {
    const r = scoreAce(standardizedResponses.ace);
    if (r) result.ace = r;
  }
  if (assessments.includes('aq10') && standardizedResponses.aq10) {
    const r = scoreAq10(standardizedResponses.aq10);
    if (r) result.aq10 = r;
  }
  if (assessments.includes('isi') && standardizedResponses.isi) {
    const r = scoreIsi(standardizedResponses.isi);
    if (r) result.isi = r;
  }
  if (assessments.includes('phq2') && standardizedResponses.phq2) {
    const r = scorePhq2(standardizedResponses.phq2);
    if (r) result.phq2 = r;
  }
  if (assessments.includes('gad2') && standardizedResponses.gad2) {
    const r = scoreGad2(standardizedResponses.gad2);
    if (r) result.gad2 = r;
  }
  if (assessments.includes('catq') && standardizedResponses.catq) {
    const r = scoreCatq(standardizedResponses.catq);
    if (r) result.catq = r;
  }
  if (assessments.includes('raads14') && standardizedResponses.raads14) {
    const r = scoreRaads14(standardizedResponses.raads14);
    if (r) result.raads14 = r;
  }
  if (assessments.includes('spsq10') && standardizedResponses.spsq10) {
    const r = scoreSpsq10(standardizedResponses.spsq10);
    if (r) result.spsq10 = r;
  }
  if (assessments.includes('overload') && standardizedResponses.overload) {
    const r = scoreOverload(standardizedResponses.overload);
    if (r) result.overload = r;
  }
  if (assessments.includes('spq35') && standardizedResponses.spq35) {
    const r = scoreSpq35(standardizedResponses.spq35);
    if (r) result.spq35 = r;
  }
  if (assessments.includes('gsq30') && standardizedResponses.gsq30) {
    const r = scoreGsq30(standardizedResponses.gsq30);
    if (r) result.gsq30 = r;
  }
  if (assessments.includes('aasp') && standardizedResponses.aasp) {
    const r = scoreAasp(standardizedResponses.aasp);
    if (r) result.aasp = r;
  }
  if (assessments.includes('spm2') && standardizedResponses.spm2) {
    const r = scoreSpm2(standardizedResponses.spm2);
    if (r) result.spm2 = r;
  }
  if (assessments.includes('hsps') && standardizedResponses.hsps) {
    const r = scoreHsps(standardizedResponses.hsps);
    if (r) result.hsps = r;
  }
  if (assessments.includes('intero') && standardizedResponses.intero) {
    const r = scoreIntero(standardizedResponses.intero);
    if (r) result.intero = r;
  }
  if (assessments.includes('burnout') && standardizedResponses.burnout) {
    const r = scoreBurnout(standardizedResponses.burnout);
    if (r) result.burnout = r;
  }
  if (assessments.includes('asrs') && standardizedResponses.asrs) {
    const r = scoreAsrs(standardizedResponses.asrs);
    if (r) result.asrs = r;
  }
  if (assessments.includes('tas20') && standardizedResponses.tas20) {
    const r = scoreTas20(standardizedResponses.tas20);
    if (r) result.tas20 = r;
  }
  if (assessments.includes('ders16') && standardizedResponses.ders16) {
    const r = scoreDers16(standardizedResponses.ders16);
    if (r) result.ders16 = r;
  }
  if (assessments.includes('minispin') && standardizedResponses.minispin) {
    const r = scoreMinispin(standardizedResponses.minispin);
    if (r) result.minispin = r;
  }
  if (assessments.includes('asq') && standardizedResponses.asq) {
    const r = scoreAsq(standardizedResponses.asq);
    if (r) result.asq = r;
  }
  if (assessments.includes('sheehan') && standardizedResponses.sheehan) {
    const r = scoreSheehan(standardizedResponses.sheehan);
    if (r) result.sheehan = r;
  }
  if (assessments.includes('dest') && standardizedResponses.dest) {
    const r = scoreDest(standardizedResponses.dest);
    if (r) result.dest = r;
  }
  if (assessments.includes('epworth') && standardizedResponses.epworth) {
    const r = scoreEpworth(standardizedResponses.epworth);
    if (r) result.epworth = r;
  }
  if (assessments.includes('bps') && standardizedResponses.bps) {
    const r = scoreBps(standardizedResponses.bps);
    if (r) result.bps = r;
  }
  if (assessments.includes('rrs10') && standardizedResponses.rrs10) {
    const r = scoreRrs10(standardizedResponses.rrs10);
    if (r) result.rrs10 = r;
  }
  if (assessments.includes('swls') && standardizedResponses.swls) {
    const r = scoreSwls(standardizedResponses.swls);
    if (r) result.swls = r;
  }
  if (assessments.includes('dass21') && standardizedResponses.dass21) {
    const r = scoreDass21(standardizedResponses.dass21);
    if (r) result.dass21 = r;
  }
  if (assessments.includes('scoff') && standardizedResponses.scoff) {
    const r = scoreScoff(standardizedResponses.scoff);
    if (r) result.scoff = r;
  }
  if (assessments.includes('auditc') && standardizedResponses.auditc) {
    const r = scoreAuditc(standardizedResponses.auditc);
    if (r) result.auditc = r;
  }
  if (assessments.includes('cage') && standardizedResponses.cage) {
    const r = scoreCage(standardizedResponses.cage);
    if (r) result.cage = r;
  }
  if (assessments.includes('stopbang') && standardizedResponses.stopbang) {
    const r = scoreStopbang(standardizedResponses.stopbang);
    if (r) result.stopbang = r;
  }
  if (assessments.includes('cesd20') && standardizedResponses.cesd20) {
    const r = scoreCesd20(standardizedResponses.cesd20);
    if (r) result.cesd20 = r;
  }
  if (assessments.includes('tipi') && standardizedResponses.tipi) {
    const r = scoreTipi(standardizedResponses.tipi);
    if (r) result.tipi = r;
  }
  if (assessments.includes('pcptsd5') && standardizedResponses.pcptsd5) {
    const r = scorePcPtsd5(standardizedResponses.pcptsd5);
    if (r) result.pcptsd5 = r;
  }
  if (assessments.includes('audit10') && standardizedResponses.audit10) {
    const r = scoreAudit10(standardizedResponses.audit10);
    if (r) result.audit10 = r;
  }
  if (assessments.includes('minipip20') && standardizedResponses.minipip20) {
    const r = scoreMinipip20(standardizedResponses.minipip20);
    if (r) result.minipip20 = r;
  }
  if (assessments.includes('phq15') && standardizedResponses.phq15) {
    const r = scorePhq15(standardizedResponses.phq15);
    if (r) result.phq15 = r;
  }
  if (assessments.includes('pss10') && standardizedResponses.pss10) {
    const r = scorePss10(standardizedResponses.pss10);
    if (r) result.pss10 = r;
  }
  const flags = computeClinicalFlags(result);
  if (Object.keys(flags).length > 0) result.clinicalFlags = flags;
  const composite = computeCompositeMentalHealth(result);
  if (composite) result.compositeMentalHealth = composite;
  return result;
}

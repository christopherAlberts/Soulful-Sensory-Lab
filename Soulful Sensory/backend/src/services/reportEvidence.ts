import {
  PrismaClient,
  type Question,
  type QuestionResponse,
  SensoryCategory,
} from '@prisma/client';
import { getQuestionsForAssessment, type StandardizedQuestion } from '../config/standardizedAssessments';

const SCALE_PRESETS: Record<string, string[]> = {
  LIKERT: ['Strongly Disagree', 'Disagree', 'Neutral', 'Agree', 'Strongly Agree'],
  FREQUENCY: ['Never', 'Rarely', 'Sometimes', 'Often', 'Always'],
  INTENSITY: ['Not at all', 'Slightly', 'Moderately', 'Quite a bit', 'Extremely'],
};

export interface SensoryAnswerEvidence {
  questionId: string;
  questionText: string;
  scoringType: string;
  response: number;
  responseLabel: string;
  /** How this answer feeds category seeking/avoidance and Dunn-style summaries */
  rationale?: string;
}

export interface MoodAnswerEvidence {
  questionId: string;
  questionText: string;
  value: number;
  valueLabel: string;
  rationale?: string;
}

export interface StandardizedAnswerEvidence {
  questionId: string;
  questionText: string;
  value: number;
  valueLabel: string;
  rationale?: string;
}

export interface ReportResponseEvidence {
  sensoryByCategory: Partial<Record<SensoryCategory, SensoryAnswerEvidence[]>>;
  moodAnswers: MoodAnswerEvidence[];
  standardizedByAssessment: Record<string, StandardizedAnswerEvidence[]>;
}

function adjustedSensoryValue(response: number, reverseScoring: boolean): number {
  return reverseScoring ? 6 - response : response;
}

function sensoryRationale(question: Question, response: number): string {
  if (response === 6) {
    return 'Not applicable — this item is omitted from category seeking and sensitivity totals.';
  }
  const adj = adjustedSensoryValue(response, question.reverseScoring);
  const weighted = adj * question.weight;
  if (question.scoringType === 'NEUTRAL') {
    return (
      `Likert ${response} → adjusted ${adj} (${question.reverseScoring ? 'reverse-scored; higher endorsement flips to lower numeric contribution' : 'direct scoring'}) ` +
      `× weight ${question.weight}. Neutral scoring items are not counted toward seeking or sensitivity subtotals.`
    );
  }
  const axis = question.scoringType === 'SEEKING' ? 'seeking' : 'sensitivity';
  return (
    `Likert ${response} → adjusted ${adj} (${question.reverseScoring ? 'reverse-scored; higher endorsement flips to lower numeric contribution' : 'direct scoring'}) ` +
    `× weight ${question.weight} = ${weighted.toFixed(2)} toward this category’s ${axis} subtotal. ` +
    `Category percentages are weighted sums divided by the maximum possible for that axis, then used with other categories for quadrant emphasis scores.`
  );
}

function sensoryResponseLabel(question: Question, response: number): string {
  if (response === 6) return 'Not applicable';
  const idx = response - 1;
  if (question.scaleLabels) {
    try {
      const arr = JSON.parse(question.scaleLabels) as unknown;
      if (Array.isArray(arr) && arr[idx] != null) return String(arr[idx]);
    } catch {
      /* ignore */
    }
  }
  const preset = SCALE_PRESETS[question.scalePreset] || SCALE_PRESETS.LIKERT;
  return preset[idx] ?? `Response ${response}`;
}

export function buildSensoryEvidence(
  rows: (QuestionResponse & { question: Question })[]
): Partial<Record<SensoryCategory, SensoryAnswerEvidence[]>> {
  const byCat: Partial<Record<SensoryCategory, SensoryAnswerEvidence[]>> = {};
  const sorted = [...rows].sort(
    (a, b) =>
      a.question.orderIndex - b.question.orderIndex ||
      a.question.questionText.localeCompare(b.question.questionText)
  );
  for (const r of sorted) {
    if ((r.question.scaleType || 'Likert') !== 'Likert') continue;
    const cat = r.question.category;
    if (!byCat[cat]) byCat[cat] = [];
    byCat[cat]!.push({
      questionId: r.question.id,
      questionText: r.question.questionText,
      scoringType: r.question.scoringType,
      response: r.response,
      responseLabel: sensoryResponseLabel(r.question, r.response),
      rationale: sensoryRationale(r.question, r.response),
    });
  }
  return byCat;
}

function standardizedValueLabel(q: StandardizedQuestion, value: number): string {
  const idx = value - q.min;
  if (idx >= 0 && idx < q.scale.length) return q.scale[idx];
  return String(value);
}

function standardizedRationale(assessmentId: string, q: StandardizedQuestion, value: number): string {
  const v = `This response (${value}) adds ${value} to the summed score where that item counts toward the total.`;
  switch (assessmentId) {
    case 'phq9':
      return `${v} PHQ-9 totals nine 0–3 items (past two weeks); higher sums indicate more frequent depression symptoms. Item 9 flags suicidal ideation when > 0.`;
    case 'gad7':
      return `${v} GAD-7 sums seven 0–3 anxiety items; published cutoffs map the total to severity bands shown in this report.`;
    case 'who5':
      return `${v} WHO-5 uses five items (each 0–5); responses are summed and converted to the well-being index (higher = better) in Detailed Assessments.`;
    case 'ace':
      return `${v} Each endorsed ACE counts toward the total adverse-experience score used for trauma-informed risk context.`;
    default:
      return `${v} Instrument-specific rules in Detailed Assessments combine these values into the score and interpretation you see.`;
  }
}

export function buildStandardizedEvidenceFromJson(json: string | null): Record<string, StandardizedAnswerEvidence[]> {
  if (!json) return {};
  let data: Record<string, Record<string, number>>;
  try {
    data = JSON.parse(json);
  } catch {
    return {};
  }
  const out: Record<string, StandardizedAnswerEvidence[]> = {};
  for (const [assessmentId, answers] of Object.entries(data)) {
    if (!answers || typeof answers !== 'object') continue;
    const qs = getQuestionsForAssessment(assessmentId);
    if (!qs.length) continue;
    const items: StandardizedAnswerEvidence[] = [];
    for (const sq of qs) {
      const v = answers[sq.id];
      if (typeof v !== 'number') continue;
      items.push({
        questionId: sq.id,
        questionText: sq.questionText,
        value: v,
        valueLabel: standardizedValueLabel(sq, v),
        rationale: standardizedRationale(assessmentId, sq, v),
      });
    }
    if (items.length) out[assessmentId] = items;
  }
  return out;
}

export async function buildMoodEvidence(
  prisma: PrismaClient,
  sentimentJson: string | null
): Promise<MoodAnswerEvidence[]> {
  if (!sentimentJson) return [];
  let raw: Record<string, unknown>;
  try {
    raw = JSON.parse(sentimentJson);
  } catch {
    return [];
  }
  const moodQuestions = await prisma.moodQuestion.findMany({
    where: { isActive: true },
    orderBy: { orderIndex: 'asc' },
  });
  const out: MoodAnswerEvidence[] = [];
  for (const mq of moodQuestions) {
    const v = raw[mq.id];
    if (typeof v !== 'number') continue;
    let labels: string[] = [];
    try {
      labels = JSON.parse(mq.scaleLabels || '[]') as string[];
    } catch {
      labels = [];
    }
    const label =
      labels[v] ??
      (v > 0 && labels[v - 1] !== undefined ? labels[v - 1] : undefined) ??
      String(v);
    out.push({
      questionId: mq.id,
      questionText: mq.questionText,
      value: v,
      valueLabel: label,
      rationale:
        'Mood items are combined by the same sentiment model that produced the mood label, narrative, and depression-related signals on this report (not a separate scale total unless noted).',
    });
  }
  return out;
}

export async function buildReportResponseEvidence(
  prisma: PrismaClient,
  qr: {
    sentimentResponsesJson: string | null;
    standardizedResponsesJson: string | null;
    questionResponses: (QuestionResponse & { question: Question })[];
  }
): Promise<ReportResponseEvidence> {
  const sensoryByCategory = buildSensoryEvidence(qr.questionResponses);
  const standardizedByAssessment = buildStandardizedEvidenceFromJson(qr.standardizedResponsesJson);
  const moodAnswers = await buildMoodEvidence(prisma, qr.sentimentResponsesJson);
  return { sensoryByCategory, standardizedByAssessment, moodAnswers };
}

export function buildSampleResponseEvidence(assessments: string[]): ReportResponseEvidence {
  if (!assessments.length) {
    return { sensoryByCategory: {}, moodAnswers: [], standardizedByAssessment: {} };
  }
  const cats = Object.values(SensoryCategory);
  const sensoryByCategory: Partial<Record<SensoryCategory, SensoryAnswerEvidence[]>> = {};
  if (assessments.includes('sensory')) {
    for (const c of cats) {
      sensoryByCategory[c] = [
        {
          questionId: `sample-seek-${c}`,
          questionText: 'Sample: I seek out this type of sensory input.',
          scoringType: 'SEEKING',
          response: 4,
          responseLabel: 'Agree',
          rationale:
            'Example: Likert 4 → adjusted 4 × weight 1.0 toward seeking subtotal for this category. Real reports use your actual weights and reverse-scoring flags from each question.',
        },
        {
          questionId: `sample-sensitive-${c}`,
          questionText: 'Sample: I am sensitive to or bothered by this type of input.',
          scoringType: 'SENSITIVE',
          response: 2,
          responseLabel: 'Disagree',
          rationale:
            'Example: contributes adjusted value × weight toward sensitivity subtotal. Category bars and Dunn-style quadrants aggregate all items this way.',
        },
      ];
    }
  }

  const moodAnswers: MoodAnswerEvidence[] = [];
  if (assessments.includes('sentiment')) {
    moodAnswers.push(
      {
        questionId: 'sample-m1',
        questionText: 'Over the past 2 weeks, how often have you felt down, depressed, or hopeless?',
        value: 1,
        valueLabel: 'Several days',
        rationale:
          'Sample mood answer: combined with other mood items by the sentiment model to support the mood label and text summary on this report.',
      },
      {
        questionId: 'sample-m2',
        questionText: 'Right now, how would you rate your overall mood?',
        value: 3,
        valueLabel: 'Neutral',
        rationale:
          'Sample mood answer: same pipeline as above—see mood section for the derived interpretation.',
      }
    );
  }

  const standardizedByAssessment: Record<string, StandardizedAnswerEvidence[]> = {};
  for (const aid of assessments) {
    const qs = getQuestionsForAssessment(aid);
    if (qs.length === 0) continue;
    standardizedByAssessment[aid] = qs.slice(0, Math.min(4, qs.length)).map((q) => {
      const value = Math.min(q.max, Math.max(q.min, q.min + 1));
      return {
        questionId: q.id,
        questionText: q.questionText,
        value,
        valueLabel: standardizedValueLabel(q, value),
        rationale: standardizedRationale(aid, q, value),
      };
    });
  }

  return { sensoryByCategory, moodAnswers, standardizedByAssessment };
}

export function flattenSensoryEvidence(
  sensoryByCategory: Partial<Record<SensoryCategory, SensoryAnswerEvidence[]>>
): SensoryAnswerEvidence[] {
  const order = Object.values(SensoryCategory);
  const out: SensoryAnswerEvidence[] = [];
  for (const c of order) {
    const list = sensoryByCategory[c];
    if (list?.length) out.push(...list);
  }
  return out;
}

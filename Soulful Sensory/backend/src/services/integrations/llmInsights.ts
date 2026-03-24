import type { ScoringResult } from '../scoring';
import type { SentimentResult, AdditionalScores } from '../pdfReport';
import type { ReportRecommendations } from '../reportRecommendations';
import type { ReportIntegrationInsights } from './types';
import { REPORT_ACADEMIC_REFERENCES } from '../reportBibliography';

type LlmEnv = {
  openaiKey: string;
  openaiModel: string;
  openaiBaseUrl?: string;
};

const SKIP_SNAPSHOT_KEYS = new Set([
  'clinicalFlags',
  'compositeMentalHealth',
  'sensoryMentalHealthCorrelation',
]);

function buildScoreSnapshot(
  scores: ScoringResult,
  sentimentScores: SentimentResult | null,
  additionalScores: AdditionalScores | null,
  recommendations: ReportRecommendations
): Record<string, unknown> {
  const categories: Record<string, unknown> = {};
  for (const [cat, row] of Object.entries(scores.categories || {})) {
    categories[cat] = {
      seekingNormalized: row.seekingNormalized,
      avoidanceNormalized: row.avoidanceNormalized,
      interpretation: row.interpretation,
      seekingClassification: row.seekingClassification,
      avoidanceClassification: row.avoidanceClassification,
    };
  }

  const standardizedTotals: Record<string, unknown> = {};
  if (additionalScores && typeof additionalScores === 'object') {
    for (const [k, v] of Object.entries(additionalScores as Record<string, unknown>)) {
      if (SKIP_SNAPSHOT_KEYS.has(k) || v == null || typeof v !== 'object' || Array.isArray(v)) continue;
      const o = v as Record<string, unknown>;
      if (typeof o.total === 'number') standardizedTotals[k] = { total: o.total };
      else if (typeof o.index === 'number') standardizedTotals[k] = { index: o.index };
      else if (typeof o.interpretationText === 'string') standardizedTotals[k] = { note: o.interpretationText.slice(0, 200) };
    }
  }

  return {
    sensoryDominantQuadrant: scores.sensoryQuadrants?.dominantQuadrant,
    sensoryQuadrantScores: scores.sensoryQuadrants
      ? {
          lowRegistration: scores.sensoryQuadrants.lowRegistration,
          sensationSeeking: scores.sensoryQuadrants.sensationSeeking,
          sensorySensitivity: scores.sensoryQuadrants.sensorySensitivity,
          sensationAvoiding: scores.sensoryQuadrants.sensationAvoiding,
        }
      : null,
    sensoryCategories: categories,
    executiveSummary: recommendations.executiveSummary,
    clinicalPriority: recommendations.clinicalPriority,
    clinicalPriorityLabel: recommendations.clinicalPriorityLabel,
    moodLabel: sentimentScores?.moodLabel,
    overallMood: sentimentScores?.overallMood,
    moodInterpretation: sentimentScores?.interpretation,
    standardizedTotals,
    clinicalFlags: additionalScores?.clinicalFlags,
    mentalHealthNarrativePreview: recommendations.mentalHealthNarrative?.slice(0, 4),
    clinicalSynthesisPreview: recommendations.clinicalSynthesis?.slice(0, 3),
    clinicalDiscussionPreview: recommendations.clinicalDiscussionParagraphs?.slice(0, 2),
  };
}

export async function runLlmInsights(
  params: {
    scores: ScoringResult;
    sentimentScores: SentimentResult | null;
    additionalScores: AdditionalScores | null;
    recommendations: ReportRecommendations;
  },
  env: LlmEnv,
  timeoutMs: number
): Promise<NonNullable<ReportIntegrationInsights['llm']>> {
  const snapshot = buildScoreSnapshot(
    params.scores,
    params.sentimentScores,
    params.additionalScores,
    params.recommendations
  );

  const base = env.openaiBaseUrl || 'https://api.openai.com';
  const url = `${base}/v1/chat/completions`;

  const controller = new AbortController();
  const t = setTimeout(() => controller.abort(), timeoutMs);

  const allowedReferences = REPORT_ACADEMIC_REFERENCES.map((e, i) => ({
    number: i + 1,
    id: e.id,
    citation: e.citation,
  }));

  const system =
    'You help clinicians with educational language about questionnaire results. ' +
    'Return ONLY valid JSON with keys: patientEducation (array of 5-8 short strings), ' +
    'howMeasuresConnect (array of 5-8 short strings for clinicians: hypotheses linking sensory patterns to mood/screeners—not definitive conclusions), ' +
    'followUpDiscussionPrompts (array of 4-7 short strings: neutral, open-ended clinical questions), ' +
    'literatureInformedParagraphs (array of 4-6 strings; each string is one multi-sentence paragraph in formal prose), ' +
    'disclaimer (one string). ' +
    'For literatureInformedParagraphs: write as integrated paragraphs (not bullet lists). You may discuss DSM-5-TR as a nosological framework (how symptom constructs are organized in clinical practice) but do not state that this respondent meets any specific DSM-5-TR disorder. Do not output ICD-10/ICD-11 codes. ' +
    'In literatureInformedParagraphs you MUST cite only using bracketed numbers [1] through [6] that match allowedReferences in the user message—those numbers refer to the provided bibliography only. Do not cite any other sources, journals, or invented studies. ' +
    'patientEducation: plain language, minimal jargon. howMeasuresConnect: clinician-facing. Use cautious wording (may, might, could).';

  const user = JSON.stringify({
    instruction:
      'Using the snapshot and allowedReferences, produce patientEducation, howMeasuresConnect, followUpDiscussionPrompts, literatureInformedParagraphs (each paragraph several sentences, with [1]-[6] citations where appropriate), and disclaimer.',
    snapshot,
    allowedReferences,
  });

  try {
    const res = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${env.openaiKey}`,
      },
      body: JSON.stringify({
        model: env.openaiModel,
        temperature: 0.35,
        response_format: { type: 'json_object' },
        messages: [
          { role: 'system', content: system },
          { role: 'user', content: user },
        ],
      }),
      signal: controller.signal,
    });
    clearTimeout(t);

    if (!res.ok) {
      const errText = await res.text().catch(() => '');
      return {
        patientEducation: [],
        howMeasuresConnect: [],
        followUpDiscussionPrompts: [],
        literatureInformedParagraphs: [],
        disclaimer: '',
        error: `LLM HTTP ${res.status} ${errText.slice(0, 200)}`,
      };
    }

    const data = (await res.json()) as {
      choices?: Array<{ message?: { content?: string } }>;
    };
    const raw = data.choices?.[0]?.message?.content;
    if (!raw) {
      return {
        patientEducation: [],
        howMeasuresConnect: [],
        followUpDiscussionPrompts: [],
        literatureInformedParagraphs: [],
        disclaimer: '',
        error: 'Empty LLM response',
      };
    }

    const parsed = JSON.parse(raw) as {
      patientEducation?: unknown;
      howMeasuresConnect?: unknown;
      followUpDiscussionPrompts?: unknown;
      literatureInformedParagraphs?: unknown;
      disclaimer?: unknown;
    };
    const patientEducation = Array.isArray(parsed.patientEducation)
      ? parsed.patientEducation.filter((x): x is string => typeof x === 'string').slice(0, 10)
      : [];
    const howMeasuresConnect = Array.isArray(parsed.howMeasuresConnect)
      ? parsed.howMeasuresConnect.filter((x): x is string => typeof x === 'string').slice(0, 10)
      : [];
    const followUpDiscussionPrompts = Array.isArray(parsed.followUpDiscussionPrompts)
      ? parsed.followUpDiscussionPrompts.filter((x): x is string => typeof x === 'string').slice(0, 10)
      : [];
    const literatureInformedParagraphs = Array.isArray(parsed.literatureInformedParagraphs)
      ? parsed.literatureInformedParagraphs.filter((x): x is string => typeof x === 'string').slice(0, 8)
      : [];
    const disclaimer =
      typeof parsed.disclaimer === 'string'
        ? parsed.disclaimer
        : 'This text was model-generated for education only; it is not medical advice.';

    return {
      patientEducation,
      howMeasuresConnect,
      followUpDiscussionPrompts,
      literatureInformedParagraphs,
      disclaimer,
    };
  } catch (e) {
    clearTimeout(t);
    return {
      patientEducation: [],
      howMeasuresConnect: [],
      followUpDiscussionPrompts: [],
      literatureInformedParagraphs: [],
      disclaimer: '',
      error: e instanceof Error ? e.message : 'LLM request failed',
    };
  }
}

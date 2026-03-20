import type { ScoringResult } from '../scoring';
import type { SentimentResult, AdditionalScores } from '../pdfReport';
import type { ReportRecommendations } from '../reportRecommendations';
import type { ReportIntegrationInsights } from './types';

type LlmEnv = {
  openaiKey: string;
  openaiModel: string;
  openaiBaseUrl?: string;
};

function buildScoreSnapshot(
  scores: ScoringResult,
  sentimentScores: SentimentResult | null,
  additionalScores: AdditionalScores | null,
  recommendations: ReportRecommendations
): Record<string, unknown> {
  return {
    sensoryDominantQuadrant: scores.sensoryQuadrants?.dominantQuadrant,
    executiveSummary: recommendations.executiveSummary,
    clinicalPriority: recommendations.clinicalPriority,
    clinicalPriorityLabel: recommendations.clinicalPriorityLabel,
    moodLabel: sentimentScores?.moodLabel,
    phq9: additionalScores?.phq9?.total,
    gad7: additionalScores?.gad7?.total,
    who5Index: additionalScores?.who5?.index,
    compositeMentalHealth: additionalScores?.compositeMentalHealth?.index,
    clinicalFlags: additionalScores?.clinicalFlags,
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

  const system =
    'You help clinicians with educational, non-diagnostic language about questionnaire results. ' +
    'Return ONLY valid JSON with keys: patientEducation (array of 3-5 short strings), disclaimer (one string). ' +
    'Do not diagnose. Do not cite fake studies. Use cautious wording (may, might, consider). ' +
    'patientEducation must be suitable for a patient or family member; avoid jargon.';

  const user = JSON.stringify({
    instruction: 'Given this score snapshot, produce patientEducation bullets and a short disclaimer.',
    snapshot,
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
        disclaimer: '',
        error: `LLM HTTP ${res.status} ${errText.slice(0, 200)}`,
      };
    }

    const data = (await res.json()) as {
      choices?: Array<{ message?: { content?: string } }>;
    };
    const raw = data.choices?.[0]?.message?.content;
    if (!raw) {
      return { patientEducation: [], disclaimer: '', error: 'Empty LLM response' };
    }

    const parsed = JSON.parse(raw) as { patientEducation?: unknown; disclaimer?: unknown };
    const patientEducation = Array.isArray(parsed.patientEducation)
      ? parsed.patientEducation.filter((x): x is string => typeof x === 'string').slice(0, 6)
      : [];
    const disclaimer =
      typeof parsed.disclaimer === 'string'
        ? parsed.disclaimer
        : 'This text was model-generated for education only; it is not medical advice.';

    return { patientEducation, disclaimer };
  } catch (e) {
    clearTimeout(t);
    return {
      patientEducation: [],
      disclaimer: '',
      error: e instanceof Error ? e.message : 'LLM request failed',
    };
  }
}

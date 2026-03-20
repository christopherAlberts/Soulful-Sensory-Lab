import type { ScoringResult } from '../scoring';
import type { SentimentResult, AdditionalScores } from '../pdfReport';
import type { ReportRecommendations } from '../reportRecommendations';
import type { VendorWebhookConfig } from '../../config/integrationEnv';

export type VendorPayload = {
  source: 'soulful-sensory';
  kind: 'report_integration_relay';
  assessmentsIncluded: string[];
  sensoryDominantQuadrant?: string;
  scoreSummary: Record<string, unknown>;
  clinicalPriority?: number;
};

export function buildVendorPayload(params: {
  scores: ScoringResult;
  sentimentScores: SentimentResult | null;
  additionalScores: AdditionalScores | null;
  recommendations: ReportRecommendations;
  assessmentsIncluded: string[];
}): VendorPayload {
  const add = params.additionalScores;
  const scoreSummary: Record<string, unknown> = {};
  if (add?.phq9?.total != null) scoreSummary.phq9_total = add.phq9.total;
  if (add?.gad7?.total != null) scoreSummary.gad7_total = add.gad7.total;
  if (add?.who5?.index != null) scoreSummary.who5_index = add.who5.index;
  if (add?.compositeMentalHealth?.index != null) scoreSummary.composite_mental_health = add.compositeMentalHealth.index;

  return {
    source: 'soulful-sensory',
    kind: 'report_integration_relay',
    assessmentsIncluded: params.assessmentsIncluded,
    sensoryDominantQuadrant: params.scores.sensoryQuadrants?.dominantQuadrant,
    scoreSummary,
    clinicalPriority: params.recommendations.clinicalPriority,
  };
}

export async function relayVendorWebhooks(
  webhooks: VendorWebhookConfig[],
  payload: VendorPayload,
  timeoutMs: number
): Promise<{ targets: string[]; allAccepted: boolean; errors?: string[] }> {
  const errors: string[] = [];
  let allAccepted = true;

  await Promise.all(
    webhooks.map(async (w) => {
      const controller = new AbortController();
      const t = setTimeout(() => controller.abort(), timeoutMs);
      try {
        const res = await fetch(w.url, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'X-Integration-Source': 'soulful-sensory' },
          body: JSON.stringify({ ...payload, vendorTarget: w.name }),
          signal: controller.signal,
        });
        clearTimeout(t);
        if (!res.ok) {
          allAccepted = false;
          errors.push(`${w.name}: HTTP ${res.status}`);
        }
      } catch (e) {
        clearTimeout(t);
        allAccepted = false;
        errors.push(`${w.name}: ${e instanceof Error ? e.message : 'failed'}`);
      }
    })
  );

  return {
    targets: webhooks.map((w) => w.name),
    allAccepted,
    errors: errors.length ? errors : undefined,
  };
}

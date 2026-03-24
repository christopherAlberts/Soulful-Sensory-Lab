import type { ScoringResult } from '../scoring';
import type { SentimentResult, AdditionalScores } from '../pdfReport';
import type { ReportRecommendations } from '../reportRecommendations';
import { loadIntegrationEnv } from '../../config/integrationEnv';
import { runAwellCrossCheck } from './awellCrossCheck';
import { runHarmonyInstrumentMatch } from './harmonyMatch';
import { runLlmInsights } from './llmInsights';
import { buildVendorPayload, relayVendorWebhooks } from './vendorWebhooks';
import type { ReportIntegrationInsights } from './types';

export async function gatherReportIntegrationInsights(params: {
  scores: ScoringResult;
  sentimentScores: SentimentResult | null;
  additionalScores: AdditionalScores | null;
  recommendations: ReportRecommendations;
  standardizedResponses: Record<string, Record<string, number>> | null;
  assessmentsIncluded: string[];
}): Promise<ReportIntegrationInsights> {
  const env = loadIntegrationEnv();
  const generatedAt = new Date().toISOString();

  const awellCrossCheck = runAwellCrossCheck(params.standardizedResponses, params.additionalScores);

  const [harmonySettled, llmSettled, vendorSettled] = await Promise.allSettled([
    env.harmonyEnabled
      ? runHarmonyInstrumentMatch(params.assessmentsIncluded, env.harmonyBaseUrl, 12_000)
      : Promise.resolve(null),
    env.llmEnabled && env.openaiKey
      ? runLlmInsights(
          {
            scores: params.scores,
            sentimentScores: params.sentimentScores,
            additionalScores: params.additionalScores,
            recommendations: params.recommendations,
          },
          { openaiKey: env.openaiKey, openaiModel: env.openaiModel, openaiBaseUrl: env.openaiBaseUrl },
          18_000
        )
      : Promise.resolve(null),
    env.vendorRelayEnabled && env.vendorWebhooks.length > 0
      ? relayVendorWebhooks(
          env.vendorWebhooks,
          buildVendorPayload({
            scores: params.scores,
            sentimentScores: params.sentimentScores,
            additionalScores: params.additionalScores,
            recommendations: params.recommendations,
            assessmentsIncluded: params.assessmentsIncluded,
          }),
          6_000
        )
      : Promise.resolve(null),
  ]);

  const out: ReportIntegrationInsights = { generatedAt, awellCrossCheck };

  if (env.harmonyEnabled) {
    if (harmonySettled.status === 'fulfilled' && harmonySettled.value) {
      out.harmony = harmonySettled.value.error
        ? { summaryLines: harmonySettled.value.summaryLines, error: harmonySettled.value.error }
        : { summaryLines: harmonySettled.value.summaryLines };
    } else if (harmonySettled.status === 'rejected') {
      out.harmony = {
        summaryLines: [],
        error: harmonySettled.reason instanceof Error ? harmonySettled.reason.message : 'Harmony failed',
      };
    }
  }

  if (env.llmEnabled && env.openaiKey) {
    if (llmSettled.status === 'fulfilled' && llmSettled.value) {
      out.llm = llmSettled.value;
    } else if (llmSettled.status === 'rejected') {
      out.llm = {
        patientEducation: [],
        disclaimer: '',
        error: llmSettled.reason instanceof Error ? llmSettled.reason.message : 'LLM failed',
      };
    }
  }

  if (env.vendorRelayEnabled && env.vendorWebhooks.length > 0) {
    if (vendorSettled.status === 'fulfilled' && vendorSettled.value) {
      out.vendorRelay = vendorSettled.value;
    } else if (vendorSettled.status === 'rejected') {
      out.vendorRelay = {
        targets: env.vendorWebhooks.map((w) => w.name),
        allAccepted: false,
        errors: [vendorSettled.reason instanceof Error ? vendorSettled.reason.message : 'Vendor relay failed'],
      };
    }
  }

  return out;
}

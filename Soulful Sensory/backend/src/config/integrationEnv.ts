/**
 * Optional third-party / external enrichment for reports.
 *
 * Environment variables (all optional):
 *
 * - INTEGRATIONS_HARMONY=true — POST instrument definitions to Harmony (no patient text).
 * - HARMONY_API_BASE_URL — default https://api.harmonydata.ac.uk
 *
 * - INTEGRATIONS_LLM=true — call OpenAI-compatible chat API for extra educational bullets.
 * - OPENAI_API_KEY or INTEGRATIONS_OPENAI_KEY
 * - OPENAI_BASE_URL — optional (Azure / proxy)
 * - INTEGRATIONS_OPENAI_MODEL — default gpt-4o-mini
 *
 * - INTEGRATIONS_VENDOR_RELAY=true — POST anonymized score summary to configured webhooks.
 * - PSYPACK_WEBHOOK_URL, HIBOOP_WEBHOOK_URL, LINEAR_HEALTH_WEBHOOK_URL, CATMH_WEBHOOK_URL
 *
 * Awell Score (@awell-health/awell-score) runs locally when item-level PHQ-9/GAD-7
 * responses exist — no env flag, no outbound call.
 */

function truthy(v: string | undefined): boolean {
  return v === '1' || v?.toLowerCase() === 'true';
}

export type VendorWebhookConfig = { name: string; url: string };

export function loadIntegrationEnv(): {
  harmonyEnabled: boolean;
  harmonyBaseUrl: string;
  llmEnabled: boolean;
  openaiKey: string | undefined;
  openaiModel: string;
  openaiBaseUrl: string | undefined;
  vendorRelayEnabled: boolean;
  vendorWebhooks: VendorWebhookConfig[];
} {
  const vendorWebhooks: VendorWebhookConfig[] = [
    { name: 'psypack', url: process.env.PSYPACK_WEBHOOK_URL || '' },
    { name: 'hiboop', url: process.env.HIBOOP_WEBHOOK_URL || '' },
    { name: 'linear_health', url: process.env.LINEAR_HEALTH_WEBHOOK_URL || '' },
    { name: 'cat_mh', url: process.env.CATMH_WEBHOOK_URL || '' },
  ].filter((x) => x.url.length > 0);

  return {
    harmonyEnabled: truthy(process.env.INTEGRATIONS_HARMONY),
    harmonyBaseUrl: (process.env.HARMONY_API_BASE_URL || 'https://api.harmonydata.ac.uk').replace(/\/$/, ''),
    llmEnabled: truthy(process.env.INTEGRATIONS_LLM),
    openaiKey: process.env.OPENAI_API_KEY || process.env.INTEGRATIONS_OPENAI_KEY,
    openaiModel: process.env.INTEGRATIONS_OPENAI_MODEL || 'gpt-4o-mini',
    openaiBaseUrl: process.env.OPENAI_BASE_URL?.replace(/\/$/, ''),
    vendorRelayEnabled: truthy(process.env.INTEGRATIONS_VENDOR_RELAY),
    vendorWebhooks,
  };
}

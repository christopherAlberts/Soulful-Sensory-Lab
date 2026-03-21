import { createHash } from 'node:crypto';

/** Bump when questionnaire flow, scoring, or battery semantics change materially */
export const QUESTIONNAIRE_SCHEMA_VERSION = '2025.03';

export function batteryFingerprint(assessmentIds: string[]): string {
  return createHash('sha256')
    .update([...assessmentIds].sort().join('|'))
    .digest('hex')
    .slice(0, 16);
}

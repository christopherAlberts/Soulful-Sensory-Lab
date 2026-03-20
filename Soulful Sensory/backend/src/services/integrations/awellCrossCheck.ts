import { ScoreLibrary } from '@awell-health/awell-score';
import type { AdditionalScores } from '../pdfReport';
import type { ReportIntegrationInsights } from './types';

function mapPhq9(responses: Record<string, number>): Record<string, unknown> | null {
  const out: Record<string, unknown> = {};
  for (let i = 1; i <= 9; i++) {
    const id = `phq9_q${i}`;
    const v = responses[id];
    if (typeof v !== 'number' || v < 0 || v > 3) return null;
    out[`PHQ9_Q${String(i).padStart(2, '0')}`] = v;
  }
  return out;
}

function mapGad7(responses: Record<string, number>): Record<string, unknown> | null {
  const out: Record<string, unknown> = {};
  for (let i = 1; i <= 7; i++) {
    const id = `gad7_q${i}`;
    const v = responses[id];
    if (typeof v !== 'number' || v < 0 || v > 3) return null;
    out[`GAD7_Q${String(i).padStart(2, '0')}`] = v;
  }
  return out;
}

export function runAwellCrossCheck(
  standardizedResponses: Record<string, Record<string, number>> | null,
  additionalScores: AdditionalScores | null
): ReportIntegrationInsights['awellCrossCheck'] {
  if (!standardizedResponses) return undefined;

  const out: NonNullable<ReportIntegrationInsights['awellCrossCheck']> = {};

  const phqRaw = standardizedResponses.phq9;
  if (phqRaw) {
    const payload = mapPhq9(phqRaw);
    const ours = additionalScores?.phq9?.total;
    if (payload && typeof ours === 'number') {
      try {
        const r = ScoreLibrary.phq_9.calculate({
          payload,
          opts: { strictMode: true, nullOnMissingInputs: true },
        });
        const awellScore = r.PHQ9_SCORE;
        const awellNum = typeof awellScore === 'number' ? Math.round(awellScore) : null;
        out.phq9 = {
          ours,
          awell: awellNum,
          match: awellNum != null ? awellNum === ours : null,
          interpretation: typeof r.PHQ9_INTERPRETATION === 'string' ? r.PHQ9_INTERPRETATION : null,
          note:
            awellNum != null && awellNum !== ours
              ? 'Awell Score library total differs from stored PHQ-9 total — verify item responses.'
              : undefined,
        };
      } catch {
        out.phq9 = { ours, awell: null, match: null, note: 'Awell PHQ-9 calculation could not run (invalid payload).' };
      }
    }
  }

  const gadRaw = standardizedResponses.gad7;
  if (gadRaw) {
    const payload = mapGad7(gadRaw);
    const ours = additionalScores?.gad7?.total;
    if (payload && typeof ours === 'number') {
      try {
        const r = ScoreLibrary.gad_7.calculate({
          payload,
          opts: { strictMode: true, nullOnMissingInputs: true },
        });
        const awellScore = r.GAD7_SCORE;
        const awellNum = typeof awellScore === 'number' ? Math.round(awellScore) : null;
        out.gad7 = {
          ours,
          awell: awellNum,
          match: awellNum != null ? awellNum === ours : null,
          interpretation: typeof r.GAD7_INTERPRETATION === 'string' ? r.GAD7_INTERPRETATION : null,
          note:
            awellNum != null && awellNum !== ours
              ? 'Awell Score library total differs from stored GAD-7 total — verify item responses.'
              : undefined,
        };
      } catch {
        out.gad7 = { ours, awell: null, match: null, note: 'Awell GAD-7 calculation could not run (invalid payload).' };
      }
    }
  }

  return Object.keys(out).length > 0 ? out : undefined;
}

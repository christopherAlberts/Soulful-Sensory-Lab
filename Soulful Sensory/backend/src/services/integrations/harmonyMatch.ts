import { randomUUID } from 'crypto';
import { getQuestionsForAssessment } from '../../config/standardizedAssessments';

const PHQ_INTRO = 'Over the last 2 weeks, how often have you been bothered by any of the following problems?';
const GAD_INTRO = 'Over the last 2 weeks, how often have you been bothered by the following problems?';

function buildInstrument(assessmentId: string, instrumentName: string, intro: string) {
  const qs = getQuestionsForAssessment(assessmentId);
  if (!qs.length) return null;
  return {
    file_id: randomUUID(),
    instrument_id: randomUUID(),
    instrument_name: instrumentName,
    file_name: `${instrumentName}.json`,
    file_type: 'txt' as const,
    language: 'en' as const,
    questions: qs.map((q, idx) => ({
      question_no: String(idx + 1),
      question_intro: intro,
      question_text: q.questionText,
      options: q.scale,
      source_page: 0,
    })),
  };
}

function pickPair(assessmentsIncluded: string[]): [string, string, string, string] | null {
  const set = new Set(assessmentsIncluded);
  if (set.has('phq9') && set.has('gad7')) return ['phq9', 'PHQ-9', 'gad7', 'GAD-7'];
  if (set.has('phq9') && set.has('who5')) return ['phq9', 'PHQ-9', 'who5', 'WHO-5'];
  if (set.has('gad7') && set.has('who5')) return ['gad7', 'GAD-7', 'who5', 'WHO-5'];
  if (set.has('phq9') && set.has('pss4')) return ['phq9', 'PHQ-9', 'pss4', 'PSS-4'];
  return null;
}

export async function runHarmonyInstrumentMatch(
  assessmentsIncluded: string[],
  harmonyBaseUrl: string,
  timeoutMs: number
): Promise<{ summaryLines: string[]; error?: string } | null> {
  const pair = pickPair(assessmentsIncluded);
  if (!pair) {
    return {
      summaryLines: [
        'Harmony instrument match skipped: need at least two supported instruments in the battery (e.g. PHQ-9 + GAD-7).',
      ],
    };
  }

  const [idA, nameA, idB, nameB] = pair;
  const introA = idA === 'gad7' ? GAD_INTRO : PHQ_INTRO;
  const introB = idB === 'gad7' ? GAD_INTRO : PHQ_INTRO;
  const instA = buildInstrument(idA, nameA, introA);
  const instB = buildInstrument(idB, nameB, introB);
  if (!instA || !instB) {
    return { summaryLines: [], error: 'Could not load local question lists for Harmony.' };
  }

  const controller = new AbortController();
  const t = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const res = await fetch(`${harmonyBaseUrl}/text/match?include_catalogue_matches=false`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        instruments: [instA, instB],
        parameters: {
          framework: 'huggingface',
          model: 'sentence-transformers/paraphrase-multilingual-MiniLM-L12-v2',
        },
      }),
      signal: controller.signal,
    });
    clearTimeout(t);

    if (!res.ok) {
      return { summaryLines: [], error: `Harmony HTTP ${res.status}` };
    }

    const data = (await res.json()) as {
      instrument_to_instrument_similarities?: Array<{
        instrument_1_name: string;
        instrument_2_name: string;
        precision: number;
        recall: number;
        f1: number;
      }>;
    };

    const sim = data.instrument_to_instrument_similarities?.[0];
    if (!sim) {
      return { summaryLines: ['Harmony returned no instrument-level similarity matrix.'] };
    }

    const summaryLines = [
      `Harmony (harmonydata.ac.uk) semantic alignment between ${sim.instrument_1_name} and ${sim.instrument_2_name}: F1 ${sim.f1.toFixed(3)}, precision ${sim.precision.toFixed(3)}, recall ${sim.recall.toFixed(3)}.`,
      'Higher F1 suggests more overlapping item content across forms (research / harmonization context, not a patient score).',
    ];
    return { summaryLines };
  } catch (e) {
    clearTimeout(t);
    const msg = e instanceof Error ? e.message : 'Harmony request failed';
    return { summaryLines: [], error: msg };
  }
}

/**
 * Prose clinical discussion with numbered citations into REPORT_ACADEMIC_REFERENCES.
 * Wording is educational; does not assert DSM diagnoses from questionnaires alone.
 */

import type { ScoringResult } from './scoring';
import type { SentimentResult } from './pdfReport';
import { refMarker } from './reportBibliography';

const R = {
  dsm: () => refMarker(1),
  dunn: () => refMarker(2),
  phq9: () => refMarker(3),
  gad7: () => refMarker(4),
  who5: () => refMarker(5),
  ace: () => refMarker(6),
};

const CATEGORY_LABELS: Record<string, string> = {
  VISUAL: 'visual',
  AUDITORY: 'auditory',
  TACTILE: 'tactile',
  PROPRIOCEPTIVE: 'proprioceptive',
  VESTIBULAR: 'vestibular',
  OLFACTORY: 'olfactory',
  GUSTATORY: 'gustatory',
  COMBINED_SENSORY_INPUT: 'combined sensory input',
};

export function buildClinicalDiscussionParagraphs(params: {
  scores: ScoringResult;
  sentimentScores: SentimentResult | null;
  additionalScores: Record<string, unknown>;
}): string[] {
  const { scores, sentimentScores, additionalScores: as } = params;
  const quadrants = scores.sensoryQuadrants;
  const catMap = scores.categories as Record<
    string,
    {
      seekingNormalized: number;
      avoidanceNormalized: number;
      interpretation: string;
    }
  >;
  const paragraphs: string[] = [];

  paragraphs.push(
    `This report integrates questionnaire-derived sensory processing patterns with brief mood and standardized screening measures. ` +
      `The sensory section uses a Dunn-style quadrant framework (relative emphasis across registration, seeking, sensitivity, and avoiding patterns) that is widely used in occupational therapy and developmental contexts to organize how individuals register and respond to sensory input ${R.dunn()}. ` +
      `Separately, when depression, anxiety, or well-being screeners appear, their scores reflect symptom burden or well-being on validated self-report scales—not a substitute for a structured diagnostic interview. ` +
      `The Diagnostic and Statistical Manual of Mental Disorders, Fifth Edition, Text Revision (DSM-5-TR) describes categorical diagnoses used in clinical practice; mapping from a single screening score to a DSM-5-TR category requires clinician judgment and additional history ${R.dsm()}.`
  );

  if (!quadrants) {
    paragraphs.push(
      `Quadrant-style weighting was not available for this extract; modality-level seeking and avoidance scores below still describe relative sensory patterns. ` +
        `When quadrants are present on other exports, they summarize how average seeking and avoidance across systems map onto Dunn’s four-pattern model ${R.dunn()}.`
    );
  }

  if (quadrants) {
    const d = quadrants.dominantQuadrant;
    const dLabel: Record<string, string> = {
      lowRegistration: 'low registration',
      sensationSeeking: 'sensation seeking',
      sensorySensitivity: 'sensory sensitivity',
      sensationAvoiding: 'sensation avoiding',
      balanced: 'balanced (no single dominant quadrant)',
    };
    const dom = dLabel[d] || d;
    paragraphs.push(
      `On this administration, the relative quadrant emphasis centers on a ${dom} pattern, with numeric weights of ` +
        `${quadrants.lowRegistration} (low registration), ${quadrants.sensationSeeking} (sensation seeking), ` +
        `${quadrants.sensorySensitivity} (sensory sensitivity), and ${quadrants.sensationAvoiding} (sensation avoiding) on the 0–100 weighting used in this report. ` +
        `${quadrants.interpretation ? `The model’s summary line reads: ${quadrants.interpretation} ` : ''}` +
        `Clinically, the dominant label summarizes the strongest relative pull among quadrants, but subdominant quadrants still inform everyday demands (e.g., a secondary sensitivity pattern may matter in noisy settings even when avoidance is primary) ${R.dunn()}.`
    );

    const elevated = Object.entries(catMap || {}).filter(
      ([, s]) => s.seekingNormalized >= 70 || s.avoidanceNormalized >= 70
    );
    if (elevated.length > 0) {
      const bits = elevated.map(([c, s]) => {
        const lab = CATEGORY_LABELS[c] || c.toLowerCase();
        const parts: string[] = [];
        if (s.seekingNormalized >= 70) parts.push(`seeking ${s.seekingNormalized}%`);
        if (s.avoidanceNormalized >= 70) parts.push(`avoidance ${s.avoidanceNormalized}%`);
        return `${lab} (${parts.join(', ')}; pattern “${s.interpretation}”)`;
      });
      paragraphs.push(
        `At the modality level, one or more sensory systems show marked seeking and/or avoidance (≥70% on this battery’s normalized scales): ${bits.join('; ')}. ` +
          `These patterns suggest where environmental load, anticipation of input, and compensatory strategies may deserve the most attention in history-taking and collaborative planning. ` +
          `They should be interpreted alongside developmental history, medical factors, and mental health context rather than as isolated labels ${R.dunn()}.`
      );
    } else {
      paragraphs.push(
        `Across the seven sensory modalities scored here, no single system reached the ≥70% threshold on seeking or avoidance that this report flags as “marked” for triage purposes; ` +
          `that does not rule out situational sensitivity or context-specific difficulties, which structured interview and observation often clarify ${R.dunn()}.`
      );
    }
  }

  if (sentimentScores) {
    const mood =
      sentimentScores.moodLabel.charAt(0).toUpperCase() + sentimentScores.moodLabel.slice(1);
    let m = sentimentScores.overallMood;
    if (m > 0 && m <= 1) m *= 100;
    paragraphs.push(
      `The brief in-session mood items summarize self-reported affect as “${mood}” with an overall mood index compatible with the instrument’s scaling. ` +
        `Face-valid mood questions complement standardized screeners but are not themselves normed diagnostic tools; they help frame how the respondent experienced the day or week relative to sensory and stress demands. ` +
        `When mood appears low alongside elevated depression or anxiety scores, clinical discussion typically explores sleep, stressors, safety, and functional impairment in parallel ${R.dsm()}.`
    );
  }

  const phq9 = as.phq9 as { total: number; interpretationText?: string } | undefined;
  if (phq9) {
    paragraphs.push(
      `The PHQ-9 total of ${phq9.total}/27 falls within the severity band described in the original validation and routine-use literature for this instrument ${R.phq9()}. ` +
        `The PHQ-9 is a well-established measure of depressive symptom severity over the prior two weeks; higher scores warrant thoughtful follow-up, including safety assessment when indicated. ` +
        `DSM-5-TR criteria for major depressive episode specify symptom count, duration, impairment, and exclusion of other explanations; a questionnaire score alone cannot establish that those criteria are met ${R.dsm()}.` +
        (phq9.interpretationText
          ? ` The score’s descriptive interpretation on this platform is: ${phq9.interpretationText}.`
          : '')
    );
  }

  const gad7 = as.gad7 as { total: number; interpretationText?: string } | undefined;
  if (gad7) {
    paragraphs.push(
      `The GAD-7 total of ${gad7.total}/21 indexes generalized anxiety symptoms over the prior two weeks as defined in the instrument’s development sample and cut-point guidance ${R.gad7()}. ` +
        `Moderate-to-severe scores commonly prompt further assessment of worry themes, somatic anxiety, and impairment. ` +
        `DSM-5-TR separates generalized anxiety disorder, panic, social anxiety, and other anxiety presentations; screening totals inform triage but do not specify which presentation is primary without clinical interview ${R.dsm()}.` +
        (gad7.interpretationText ? ` Descriptive interpretation: ${gad7.interpretationText}.` : '')
    );
  }

  const who5 = as.who5 as { index: number; interpretationText?: string } | undefined;
  if (who5) {
    paragraphs.push(
      `The WHO-5 well-being index (${who5.index}/100) captures subjective psychological well-being over the prior two weeks and is widely used in primary care and research as a short outcome measure ${R.who5()}. ` +
        `Lower scores suggest reduced positive mood and vitality and often prompt exploration of contributing factors (sleep, pain, mood disorder, life stress) rather than standing alone as a diagnosis.` +
        (who5.interpretationText ? ` Interpretive text for this administration: ${who5.interpretationText}.` : '')
    );
  }

  const ace = as.ace as { total: number; interpretationText?: string } | undefined;
  if (ace) {
    paragraphs.push(
      `The ACE score (${ace.total}/10) counts retrospectively reported adverse childhood experiences in categories studied in the landmark ACE work, which linked cumulative adversity to later health and functioning risks ${R.ace()}. ` +
        `Higher counts inform trauma-informed framing and sensitivity in the therapeutic relationship; they do not, by themselves, define a current DSM-5-TR disorder.` +
        (ace.interpretationText ? ` Platform interpretation note: ${ace.interpretationText}.` : '')
    );
  }

  const correlation = as.sensoryMentalHealthCorrelation as { summary?: string } | undefined;
  const flags = as.clinicalFlags as
    | { suicideRisk?: boolean; highAce?: boolean; combinedAnxietyDepression?: boolean }
    | undefined;
  if (correlation?.summary || flags?.combinedAnxietyDepression || flags?.suicideRisk) {
    let extra = '';
    if (correlation?.summary) {
      extra = `Integrated summary from this battery’s scoring logic: ${correlation.summary} `;
    }
    paragraphs.push(
      `${extra}` +
        `Sensory processing differences and affective symptoms frequently co-occur in clinical and community samples; mechanistic models include heightened arousal to sensory input, cognitive load from masking or avoidance, and overlap with anxiety phenomena described across both occupational therapy and psychiatric nosology ${R.dunn()} ${R.dsm()}. ` +
        `When suicide risk is flagged on a screening item, established practice is to move immediately to protocol-driven safety assessment rather than inferring risk solely from sensory scores ${R.dsm()}.`
    );
  }

  const composite = as.compositeMentalHealth as { index: number; components?: string[] } | undefined;
  if (composite) {
    paragraphs.push(
      `The composite mental health index (${composite.index}/100) aggregates the standardized instruments that were actually completed in this session (${(composite.components ?? []).join(', ') || 'see detailed results'}). ` +
        `It is an internal snapshot metric for trending and triage within this platform, not a published standalone diagnostic instrument; interpretation should reference the contributing measures and DSM-5-TR considerations where relevant ${R.dsm()}.`
    );
  }

  paragraphs.push(
    `Conclusion. Taken together, the data support a structured discussion of sensory preferences and thresholds, mood and well-being, and any elevated screening scores—with priorities driven first by safety, then by functional impairment, then by patient-defined goals. ` +
      `Formal conclusions about DSM-5-TR diagnoses, differential diagnosis, and treatment selection remain the responsibility of a licensed clinician after interview, collateral information, and, when appropriate, longitudinal monitoring ${R.dsm()}. ` +
      `Re-administration after interventions or life changes helps distinguish stable traits from state-dependent shifts ${R.dunn()}.`
  );

  return paragraphs;
}

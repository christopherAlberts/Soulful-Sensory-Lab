/**
 * Maps Soulful Sensory report data to FHIR R4 resources for EHR export.
 * Produces a Bundle containing Observation resources for sensory and mental health scores.
 */

import type { ScoringResult } from './scoring';
import type { SentimentResult } from './pdfReport';

const OBS_CATEGORY = {
  coding: [{ system: 'http://terminology.hl7.org/CodeSystem/observation-category', code: 'survey', display: 'Survey' }],
};

function obs(
  id: string,
  code: string,
  display: string,
  value: number | string,
  effectiveDateTime: string,
  subjectRef: string,
  system = 'http://soulfulsensory.org/codes'
): Record<string, unknown> {
  const obs: Record<string, unknown> = {
    resourceType: 'Observation',
    id,
    status: 'final',
    category: [OBS_CATEGORY],
    code: { coding: [{ system, code, display }] },
    subject: { reference: subjectRef },
    effectiveDateTime,
    meta: { profile: ['http://hl7.org/fhir/StructureDefinition/Observation'] },
  };
  if (typeof value === 'number') {
    obs.valueQuantity = { value, unit: 'score', system: 'http://unitsofmeasure.org', code: '{score}' };
  } else {
    obs.valueString = value;
  }
  return obs;
}

export function reportToFhirBundle(
  reportId: string,
  patientProfileId: string,
  createdAt: string,
  scores: ScoringResult,
  sentimentScores: SentimentResult | null,
  additionalScores: Record<string, unknown> | null
): Record<string, unknown> {
  const subjectRef = `Patient/${patientProfileId}`;
  const effective = new Date(createdAt).toISOString();
  const entries: { fullUrl: string; resource: Record<string, unknown> }[] = [];

  let idx = 0;
  const addObs = (code: string, display: string, value: number | string) => {
    const id = `obs-${reportId}-${idx++}`;
    entries.push({
      fullUrl: `urn:uuid:${id}`,
      resource: obs(id, code, display, value, effective, subjectRef),
    });
  };

  // Sensory quadrant
  if (scores.sensoryQuadrants) {
    const q = scores.sensoryQuadrants;
    addObs('sensory-dominant-quadrant', 'Sensory Dominant Quadrant', q.dominantQuadrant);
    addObs('sensory-low-registration', 'Low Registration', q.lowRegistration);
    addObs('sensory-sensation-seeking', 'Sensation Seeking', q.sensationSeeking);
    addObs('sensory-sensitivity', 'Sensory Sensitivity', q.sensorySensitivity);
    addObs('sensory-sensation-avoiding', 'Sensation Avoiding', q.sensationAvoiding);
  }

  // Category scores
  const cats = scores.categories || {};
  for (const [cat, v] of Object.entries(cats)) {
    const c = v as { seekingNormalized?: number; avoidanceNormalized?: number };
    if (c.seekingNormalized != null) addObs(`sensory-${cat}-seeking`, `${cat} Seeking`, c.seekingNormalized);
    if (c.avoidanceNormalized != null) addObs(`sensory-${cat}-avoidance`, `${cat} Avoidance`, c.avoidanceNormalized);
  }

  // Mood
  if (sentimentScores) {
    addObs('mood-overall', 'Overall Mood Score', sentimentScores.overallMood);
    addObs('mood-depression', 'Depression Score', sentimentScores.depressionScore);
  }

  // Additional standardized assessments
  const add = additionalScores || {};
  const scalarAssessments: [string, string, string][] = [
    ['phq9', 'phq9-total', 'PHQ-9 Depression Total'],
    ['gad7', 'gad7-total', 'GAD-7 Anxiety Total'],
    ['pss4', 'pss4-total', 'PSS-4 Stress Total'],
    ['k10', 'k10-total', 'K10 Distress Total'],
    ['who5', 'who5-index', 'WHO-5 Well-being Index'],
    ['cdrisc10', 'cdrisc10-total', 'CD-RISC-10 Resilience Total'],
    ['rosenberg', 'rosenberg-total', 'Rosenberg Self-Esteem Total'],
    ['pcl5', 'pcl5-total', 'PCL-5 PTSD Total'],
    ['ace', 'ace-total', 'ACE Trauma Total'],
    ['eq5d', 'eq5d-index', 'EQ-5D-5L Index'],
    ['aq10', 'aq10-total', 'AQ-10 Autism Screening Total'],
    ['isi', 'isi-total', 'ISI Insomnia Total'],
    ['phq2', 'phq2-total', 'PHQ-2 Depression Brief Total'],
    ['gad2', 'gad2-total', 'GAD-2 Anxiety Brief Total'],
    ['raads14', 'raads14-total', 'RAADS-14 Autism Total'],
    ['spsq10', 'spsq10-total', 'SPSQ-10 Sensitivity Total'],
    ['overload', 'overload-total', 'Sensory Overload Total'],
    ['intero', 'intero-total', 'Interoception Total'],
    ['burnout', 'burnout-total', 'Burnout Brief Total'],
    ['asrs', 'asrs-total', 'ASRS ADHD Total'],
    ['tas20', 'tas20-total', 'TAS-20 Alexithymia Total'],
    ['ders16', 'ders16-total', 'DERS-16 Emotional Regulation Total'],
    ['minispin', 'minispin-total', 'Mini-SPIN Social Anxiety Total'],
    ['asq', 'asq-total', 'ASQ Suicide Screening Total'],
    ['sheehan', 'sheehan-total', 'Sheehan Disability Total'],
    ['dest', 'dest-total', 'DES-T Dissociation Total'],
    ['epworth', 'epworth-total', 'Epworth Sleepiness Total'],
    ['bps', 'bps-total', 'Brief Perfectionism Total'],
    ['rrs10', 'rrs10-total', 'RRS-10 Rumination Total'],
  ];

  for (const [key, code, display] of scalarAssessments) {
    const a = add[key] as { total?: number; index?: number; indexScore?: number } | undefined;
    const val = a?.total ?? a?.index ?? a?.indexScore;
    if (val != null) addObs(code, display, val);
  }

  // Composite mental health
  const composite = add.compositeMentalHealth as { index?: number } | undefined;
  if (composite?.index != null) {
    addObs('composite-mental-health', 'Composite Mental Health Index', composite.index);
  }

  return {
    resourceType: 'Bundle',
    type: 'collection',
    timestamp: new Date().toISOString(),
    meta: {
      profile: ['http://hl7.org/fhir/StructureDefinition/Bundle'],
    },
    identifier: {
      system: 'http://soulfulsensory.org/reports',
      value: reportId,
    },
    entry: entries.map((e) => ({
      fullUrl: e.fullUrl,
      resource: e.resource,
    })),
  };
}

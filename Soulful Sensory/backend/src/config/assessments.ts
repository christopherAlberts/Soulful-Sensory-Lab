/**
 * Assessment type registry.
 * Add new assessment types here to extend the questionnaire.
 */

export const ASSESSMENT_TYPES = {
  sensory: {
    id: 'sensory',
    label: 'Sensory Profile',
    description: 'Core sensory seeking and avoidance assessment across seven sensory systems',
    required: false,
    estimatedMinutes: 5,
  },
  sentiment: {
    id: 'sentiment',
    label: 'Mood Assessment',
    description: 'Brief mood and emotional state screening',
    required: false,
    estimatedMinutes: 2,
  },
  phq9: {
    id: 'phq9',
    label: 'PHQ-9 Depression',
    description: 'Patient Health Questionnaire-9 for depression screening',
    required: false,
    estimatedMinutes: 3,
  },
  gad7: {
    id: 'gad7',
    label: 'GAD-7 Anxiety',
    description: 'Generalized Anxiety Disorder-7 screening',
    required: false,
    estimatedMinutes: 2,
  },
  pss4: {
    id: 'pss4',
    label: 'PSS-4 Stress',
    description: 'Perceived Stress Scale (4-item short form)',
    required: false,
    estimatedMinutes: 1,
  },
  who5: {
    id: 'who5',
    label: 'WHO-5 Well-being',
    description: 'WHO Well-Being Index',
    required: false,
    estimatedMinutes: 2,
  },
  k10: {
    id: 'k10',
    label: 'K10 Distress',
    description: 'Kessler-10 psychological distress scale',
    required: false,
    estimatedMinutes: 3,
  },
  cdrisc10: {
    id: 'cdrisc10',
    label: 'CD-RISC-10 Resilience',
    description: 'Connor-Davidson Resilience Scale (10-item)',
    required: false,
    estimatedMinutes: 3,
  },
  rosenberg: {
    id: 'rosenberg',
    label: 'Rosenberg Self-Esteem',
    description: 'Rosenberg Self-Esteem Scale',
    required: false,
    estimatedMinutes: 2,
  },
  pcl5: {
    id: 'pcl5',
    label: 'PCL-5 PTSD',
    description: 'PTSD Checklist for DSM-5',
    required: false,
    estimatedMinutes: 5,
  },
  ace: {
    id: 'ace',
    label: 'ACE Trauma',
    description: 'Adverse Childhood Experiences',
    required: false,
    estimatedMinutes: 3,
  },
  eq5d: {
    id: 'eq5d',
    label: 'EQ-5D-5L',
    description: 'Health-related quality of life',
    required: false,
    estimatedMinutes: 2,
  },
  aq10: {
    id: 'aq10',
    label: 'AQ-10 Autism Screening',
    description: 'Brief autism spectrum quotient screening (NICE-recommended)',
    required: false,
    estimatedMinutes: 3,
  },
  isi: {
    id: 'isi',
    label: 'ISI Insomnia',
    description: 'Insomnia Severity Index (7 items)',
    required: false,
    estimatedMinutes: 2,
  },
  phq2: {
    id: 'phq2',
    label: 'PHQ-2 Depression (Brief)',
    description: 'Ultra-brief 2-item depression screen',
    required: false,
    estimatedMinutes: 1,
  },
  gad2: {
    id: 'gad2',
    label: 'GAD-2 Anxiety (Brief)',
    description: 'Ultra-brief 2-item anxiety screen',
    required: false,
    estimatedMinutes: 1,
  },
  catq: {
    id: 'catq',
    label: 'CAT-Q Camouflaging',
    description: 'Camouflaging Autistic Traits Questionnaire',
    required: false,
    estimatedMinutes: 6,
  },
  raads14: {
    id: 'raads14',
    label: 'RAADS-14 Autism',
    description: '14-item autism screening (Eriksson et al.)',
    required: false,
    estimatedMinutes: 5,
  },
  spsq10: {
    id: 'spsq10',
    label: 'SPSQ-10 Sensitivity',
    description: 'Brief sensory processing sensitivity',
    required: false,
    estimatedMinutes: 3,
  },
  overload: {
    id: 'overload',
    label: 'Sensory Overload Brief',
    description: 'Self-reported sensory overload',
    required: false,
    estimatedMinutes: 2,
  },
  intero: {
    id: 'intero',
    label: 'Interoception Brief',
    description: 'Body awareness and emotional-body connection',
    required: false,
    estimatedMinutes: 2,
  },
  burnout: {
    id: 'burnout',
    label: 'Burnout Brief',
    description: 'Emotional exhaustion and efficacy (MBI-GS based)',
    required: false,
    estimatedMinutes: 2,
  },
} as const;

export type AssessmentId = keyof typeof ASSESSMENT_TYPES;

export const ASSESSMENT_IDS = Object.keys(ASSESSMENT_TYPES) as AssessmentId[];

export function getDefaultAssessments(): AssessmentId[] {
  return ['sensory', 'sentiment'];
}

export function parseAssessmentsJson(json: string | null): AssessmentId[] {
  if (!json) return getDefaultAssessments();
  try {
    const arr = JSON.parse(json) as string[];
    return arr.filter((id): id is AssessmentId =>
      ASSESSMENT_IDS.includes(id as AssessmentId)
    );
  } catch {
    return getDefaultAssessments();
  }
}

export function includesAssessment(assessments: AssessmentId[], id: AssessmentId): boolean {
  return assessments.includes(id);
}

const SECTION_ORDER: AssessmentId[] = [
  'sensory', 'sentiment', 'phq9', 'gad7', 'pss4', 'who5',
  'k10', 'cdrisc10', 'rosenberg', 'pcl5', 'ace', 'eq5d', 'aq10',
  'isi', 'phq2', 'gad2', 'catq', 'raads14', 'spsq10', 'overload', 'intero', 'burnout',
];

/** Build section order for questionnaire. Filter by enabled assessments. If random, shuffle. */
export function buildSectionOrder(
  assessments: AssessmentId[],
  orderMode: 'specific' | 'random'
): AssessmentId[] {
  const enabled = SECTION_ORDER.filter((id) => assessments.includes(id));
  if (orderMode === 'random') {
    const shuffled = [...enabled];
    for (let i = shuffled.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
    }
    return shuffled;
  }
  return enabled;
}

export function parseSectionOrderJson(json: string | null, assessments: AssessmentId[]): AssessmentId[] {
  if (!json) return buildSectionOrder(assessments, 'specific');
  try {
    const arr = JSON.parse(json) as string[];
    return arr.filter((id): id is AssessmentId =>
      ASSESSMENT_IDS.includes(id as AssessmentId) && assessments.includes(id as AssessmentId)
    );
  } catch {
    return buildSectionOrder(assessments, 'specific');
  }
}

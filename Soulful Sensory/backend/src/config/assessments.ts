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
  ace: {
    id: 'ace',
    label: 'ACE Trauma',
    description: 'Adverse Childhood Experiences',
    required: false,
    estimatedMinutes: 3,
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
  spq35: {
    id: 'spq35',
    label: 'SPQ-35 (Sensory Perception)',
    description: 'Basic sensory hyper/hypo sensitivity — 35-item short form',
    required: false,
    estimatedMinutes: 8,
  },
  gsq30: {
    id: 'gsq30',
    label: 'GSQ-30 (Sensory Reactivity)',
    description: 'Glasgow Sensory Questionnaire-style hyper/hypo reactivity profile',
    required: false,
    estimatedMinutes: 7,
  },
  aasp: {
    id: 'aasp',
    label: 'AASP-style Adult Sensory Profile',
    description: 'Adult/Adolescent Sensory Profile-style quadrant screener (non-licensed adaptation)',
    required: false,
    estimatedMinutes: 4,
  },
  spm2: {
    id: 'spm2',
    label: 'SPM-2-style Sensory Processing',
    description: 'Sensory Processing Measure-style functional screener (non-licensed adaptation)',
    required: false,
    estimatedMinutes: 4,
  },
  hsps: {
    id: 'hsps',
    label: 'HSPS (Highly Sensitive Person)',
    description: 'Highly sensitive person trait profile (brief)',
    required: false,
    estimatedMinutes: 4,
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
  asrs: {
    id: 'asrs',
    label: 'ASRS ADHD Screening',
    description: 'WHO Adult ADHD Self-Report Scale (6-item Part A)',
    required: false,
    estimatedMinutes: 2,
  },
  tas20: {
    id: 'tas20',
    label: 'TAS-20 Alexithymia',
    description: 'Toronto Alexithymia Scale (20 items)',
    required: false,
    estimatedMinutes: 4,
  },
  ders16: {
    id: 'ders16',
    label: 'DERS-16 Emotional Regulation',
    description: 'Difficulties in Emotion Regulation Scale (16 items)',
    required: false,
    estimatedMinutes: 3,
  },
  minispin: {
    id: 'minispin',
    label: 'Mini-SPIN Social Anxiety',
    description: '3-item social phobia screening',
    required: false,
    estimatedMinutes: 1,
  },
  asq: {
    id: 'asq',
    label: 'ASQ Suicide Screening',
    description: 'Ask Suicide-Screening Questions (4 items)',
    required: false,
    estimatedMinutes: 1,
  },
  sheehan: {
    id: 'sheehan',
    label: 'Sheehan Disability',
    description: 'Functional impairment (work, social, family)',
    required: false,
    estimatedMinutes: 1,
  },
  dest: {
    id: 'dest',
    label: 'DES-T Dissociation',
    description: 'Dissociative Experiences Scale Taxon (8 items)',
    required: false,
    estimatedMinutes: 3,
  },
  epworth: {
    id: 'epworth',
    label: 'Epworth Sleepiness',
    description: 'Daytime sleepiness (8 items)',
    required: false,
    estimatedMinutes: 2,
  },
  bps: {
    id: 'bps',
    label: 'Brief Perfectionism',
    description: '8-item perfectionism scale',
    required: false,
    estimatedMinutes: 2,
  },
  rrs10: {
    id: 'rrs10',
    label: 'RRS-10 Rumination',
    description: 'Ruminative Response Scale (10 items)',
    required: false,
    estimatedMinutes: 3,
  },
  swls: {
    id: 'swls',
    label: 'SWLS Life Satisfaction',
    description: 'Satisfaction With Life Scale (5 items)',
    required: false,
    estimatedMinutes: 1,
  },
  dass21: {
    id: 'dass21',
    label: 'DASS-21',
    description: 'Depression Anxiety Stress Scales (21 items)',
    required: false,
    estimatedMinutes: 4,
  },
  scoff: {
    id: 'scoff',
    label: 'SCOFF Eating',
    description: 'Eating disorder screening (5 items)',
    required: false,
    estimatedMinutes: 1,
  },
  auditc: {
    id: 'auditc',
    label: 'AUDIT-C Alcohol',
    description: 'Alcohol Use Disorders Identification Test – Consumption (3 items)',
    required: false,
    estimatedMinutes: 1,
  },
  cage: {
    id: 'cage',
    label: 'CAGE Alcohol',
    description: 'Classic alcohol screening (4 items)',
    required: false,
    estimatedMinutes: 1,
  },
  stopbang: {
    id: 'stopbang',
    label: 'STOP-BANG Sleep Apnea',
    description: 'Obstructive sleep apnea risk (8 items)',
    required: false,
    estimatedMinutes: 2,
  },
  cesd20: {
    id: 'cesd20',
    label: 'CES-D Depression',
    description: 'Center for Epidemiologic Studies Depression Scale (20 items)',
    required: false,
    estimatedMinutes: 5,
  },
  tipi: {
    id: 'tipi',
    label: 'TIPI Personality (Brief)',
    description: 'Ten-Item Personality Inventory (Big Five)',
    required: false,
    estimatedMinutes: 2,
  },
  pcptsd5: {
    id: 'pcptsd5',
    label: 'PC-PTSD-5',
    description: 'Primary Care PTSD Screen for DSM-5',
    required: false,
    estimatedMinutes: 2,
  },
  audit10: {
    id: 'audit10',
    label: 'AUDIT Alcohol (Full)',
    description: 'WHO Alcohol Use Disorders Identification Test (10 items)',
    required: false,
    estimatedMinutes: 3,
  },
  minipip20: {
    id: 'minipip20',
    label: 'Mini-IPIP (Big Five)',
    description: '20-item IPIP-based Big Five measure (Donnellan et al.)',
    required: false,
    estimatedMinutes: 4,
  },
  phq15: {
    id: 'phq15',
    label: 'PHQ-15 Somatic',
    description: '15-item somatic symptom severity (PHQ family)',
    required: false,
    estimatedMinutes: 3,
  },
  pss10: {
    id: 'pss10',
    label: 'PSS-10 Stress',
    description: '10-item Perceived Stress Scale (Cohen et al.)',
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
  'k10', 'cdrisc10', 'rosenberg', 'ace', 'aq10',
  'isi', 'phq2', 'gad2', 'catq', 'raads14', 'spsq10', 'overload', 'spq35', 'gsq30', 'aasp', 'spm2', 'hsps', 'intero', 'burnout',
  'asrs', 'tas20', 'ders16', 'minispin', 'asq', 'sheehan', 'dest', 'epworth', 'bps', 'rrs10',
  'swls', 'dass21', 'scoff', 'auditc', 'cage', 'stopbang', 'cesd20', 'tipi', 'pcptsd5', 'audit10',
  'minipip20', 'phq15', 'pss10',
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

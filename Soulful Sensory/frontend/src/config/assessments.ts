/**
 * Assessment type registry - must match backend config.
 * detailedDescription explains what each questionnaire measures and how it assists clinicians.
 */

export const ASSESSMENT_TYPES = {
  sensory: {
    id: 'sensory',
    label: 'Sensory Profile',
    description: 'Core sensory seeking and avoidance assessment',
    required: false,
    estimatedMinutes: 5,
    detailedDescription: 'Measures how individuals process and respond to sensory input across seven systems: visual, auditory, tactile, proprioceptive, vestibular, olfactory, and gustatory. Identifies patterns of sensory seeking (actively pursuing input) vs. sensory avoiding (withdrawing from input). Uses Dunn\'s quadrant model (Low Registration, Sensation Seeking, Sensory Sensitivity, Sensation Avoiding) to support sensory-informed interventions, especially for autism, ADHD, anxiety, and trauma.',
  },
  sentiment: {
    id: 'sentiment',
    label: 'Mood Assessment',
    description: 'Brief mood and emotional state screening',
    required: false,
    estimatedMinutes: 2,
    detailedDescription: 'A brief screening of current mood and emotional state. Captures depression-related feelings, interest levels, and overall mood. Helps clinicians quickly assess emotional well-being and identify patients who may benefit from deeper depression or anxiety screening.',
  },
  phq9: {
    id: 'phq9',
    label: 'PHQ-9 Depression',
    description: 'Patient Health Questionnaire-9 for depression screening',
    required: false,
    estimatedMinutes: 3,
    detailedDescription: 'Validated 9-item depression screener aligned with DSM criteria. Scores 0–27; cutoff ≥10 suggests moderate depression. Item 9 screens for suicidal ideation and triggers a clinical flag when endorsed. Widely used in primary care and mental health settings for screening and monitoring treatment response.',
  },
  gad7: {
    id: 'gad7',
    label: 'GAD-7 Anxiety',
    description: 'Generalized Anxiety Disorder-7 screening',
    required: false,
    estimatedMinutes: 2,
    detailedDescription: '7-item measure of generalized anxiety severity. Scores 0–21; cutoff ≥10 indicates moderate anxiety. Assesses worry, restlessness, irritability, and fear. Often used alongside PHQ-9 to screen for comorbid anxiety and depression.',
  },
  pss4: {
    id: 'pss4',
    label: 'PSS-4 Stress',
    description: 'Perceived Stress Scale (4-item short form)',
    required: false,
    estimatedMinutes: 1,
    detailedDescription: 'Short 4-item version of the Perceived Stress Scale. Measures how unpredictable, uncontrollable, and overloaded respondents felt in the past month. Useful for tracking stress levels and evaluating stress-management interventions.',
  },
  who5: {
    id: 'who5',
    label: 'WHO-5 Well-being',
    description: 'WHO Well-Being Index',
    required: false,
    estimatedMinutes: 2,
    detailedDescription: '5-item measure of positive well-being (cheerfulness, calm, energy, rest, interest). Scores 0–100; higher = better. Recommended by WHO for depression screening and monitoring well-being. Inverted scoring helps identify low well-being.',
  },
  k10: {
    id: 'k10',
    label: 'K10 Distress',
    description: 'Kessler-10 psychological distress',
    required: false,
    estimatedMinutes: 3,
    detailedDescription: '10-item measure of non-specific psychological distress (anxiety and depression symptoms) over the past 30 days. Scores 10–50; higher scores indicate greater distress. Used in population surveys and clinical screening; cutoff ≥30 suggests very high distress.',
  },
  cdrisc10: {
    id: 'cdrisc10',
    label: 'CD-RISC-10 Resilience',
    description: 'Connor-Davidson Resilience Scale',
    required: false,
    estimatedMinutes: 3,
    detailedDescription: '10-item measure of psychological resilience—the ability to bounce back from adversity. Scores 0–40; higher = greater resilience. Helps identify strengths and areas for resilience-building interventions, especially after trauma or stress.',
  },
  rosenberg: {
    id: 'rosenberg',
    label: 'Rosenberg Self-Esteem',
    description: 'Rosenberg Self-Esteem Scale',
    required: false,
    estimatedMinutes: 2,
    detailedDescription: '10-item global self-esteem scale. Scores 0–30; higher = higher self-esteem. Widely used in research and practice to assess self-worth and self-acceptance. Low scores may indicate need for self-esteem-focused work.',
  },
  ace: {
    id: 'ace',
    label: 'ACE Trauma',
    description: 'Adverse Childhood Experiences',
    required: false,
    estimatedMinutes: 3,
    detailedDescription: '10-item measure of adverse childhood experiences (abuse, neglect, household dysfunction). Scores 0–10; ≥4 indicates high ACE burden. Associated with increased health and mental health risks. Triggers a clinical flag; supports trauma-informed care planning.',
  },
  aq10: {
    id: 'aq10',
    label: 'AQ-10 Autism Screening',
    description: 'Brief autism spectrum quotient screening',
    required: false,
    estimatedMinutes: 3,
    detailedDescription: '10-item autism screening tool (Allison, Auyeung, Baron-Cohen 2012). NICE-recommended for primary care. Score ≥6 suggests referral for specialist autism assessment. Screening only; not diagnostic. Complements sensory profile given overlap between autism and sensory processing differences.',
  },
  isi: { id: 'isi', label: 'ISI Insomnia', description: 'Insomnia Severity Index (7 items)', required: false, estimatedMinutes: 2, detailedDescription: '7-item measure of insomnia severity. Links sleep and sensory regulation.' },
  phq2: { id: 'phq2', label: 'PHQ-2 Depression (Brief)', description: 'Ultra-brief 2-item depression screen', required: false, estimatedMinutes: 1, detailedDescription: 'First 2 items of PHQ-9. Quick screen; ≥3 suggests full PHQ-9.' },
  gad2: { id: 'gad2', label: 'GAD-2 Anxiety (Brief)', description: 'Ultra-brief 2-item anxiety screen', required: false, estimatedMinutes: 1, detailedDescription: 'First 2 items of GAD-7. Quick screen; ≥3 suggests full GAD-7.' },
  catq: { id: 'catq', label: 'CAT-Q Camouflaging', description: 'Camouflaging Autistic Traits Questionnaire', required: false, estimatedMinutes: 6, detailedDescription: '25-item measure of social camouflaging. Complements AQ-10; high camouflaging may lower other autism scores.' },
  raads14: { id: 'raads14', label: 'RAADS-14 Autism', description: '14-item autism screening', required: false, estimatedMinutes: 5, detailedDescription: 'Eriksson et al. 14-item autism screen. ≥14 suggests referral. 97% sensitivity.' },
  spsq10: { id: 'spsq10', label: 'SPSQ-10 Sensitivity', description: 'Brief sensory processing sensitivity', required: false, estimatedMinutes: 3, detailedDescription: '10-item sensory sensitivity scale. Measures HSP-like traits.' },
  overload: { id: 'overload', label: 'Sensory Overload Brief', description: 'Self-reported sensory overload', required: false, estimatedMinutes: 2, detailedDescription: '5-item custom scale for sensory overload frequency and impact.' },
  spq35: {
    id: 'spq35',
    label: 'SPQ-35 (Sensory Perception)',
    description: 'Basic sensory detection and discrimination — 35-item short form',
    required: false,
    estimatedMinutes: 8,
    detailedDescription:
      'Sensory Perception Quotient short form (Tavassoli et al., Molecular Autism 2014, CC BY 2.0). Measures self-reported basic sensory sensitivity across vision, hearing, touch, smell, and taste (perception-focused, not affective overload). Scoring follows the Autism Research Centre SPQ adult key. Higher totals indicate more sensitivity-indicative responses. Complements Dunn sensory profile, SPSQ-10, and the overload brief.',
  },
  gsq30: {
    id: 'gsq30',
    label: 'GSQ-30 (Sensory Reactivity)',
    description: 'Glasgow Sensory Questionnaire-style hyper/hypo reactivity profile',
    required: false,
    estimatedMinutes: 7,
    detailedDescription:
      '30-item Glasgow Sensory Questionnaire-style profile covering sensory hyperreactivity and hyporeactivity across common daily contexts. Useful for mapping modality-specific overload and under-responsiveness patterns in neurodivergent and mixed clinical populations.',
  },
  aasp: {
    id: 'aasp',
    label: 'AASP-style Adult Sensory Profile',
    description: 'Adult/Adolescent Sensory Profile-style quadrant screener (non-licensed adaptation)',
    required: false,
    estimatedMinutes: 4,
    detailedDescription:
      'Quadrant-based sensory pattern screener inspired by Adult/Adolescent Sensory Profile domains (low registration, seeking, sensitivity, avoiding). This implementation uses non-proprietary adapted items and is not a substitute for the licensed Pearson instrument.',
  },
  spm2: {
    id: 'spm2',
    label: 'SPM-2-style Sensory Processing',
    description: 'Sensory Processing Measure-style functional screener (non-licensed adaptation)',
    required: false,
    estimatedMinutes: 4,
    detailedDescription:
      'Functional sensory participation screener inspired by SPM-2 domains (social participation, planning/ideation, and multisensory reactivity). This implementation is a non-proprietary adaptation and not the licensed SPM-2 form.',
  },
  hsps: {
    id: 'hsps',
    label: 'HSPS (Highly Sensitive Person)',
    description: 'Highly sensitive person trait profile (brief)',
    required: false,
    estimatedMinutes: 4,
    detailedDescription:
      'Trait-level sensitivity profile capturing depth of processing, emotional reactivity, and overstimulation tendency. Broad transdiagnostic lens often used alongside sensory and anxiety/depression measures.',
  },
  intero: { id: 'intero', label: 'Interoception Brief', description: 'Body awareness', required: false, estimatedMinutes: 2, detailedDescription: '6-item body awareness scale. Links to emotional regulation.' },
  burnout: { id: 'burnout', label: 'Burnout Brief', description: 'Emotional exhaustion (MBI-GS based)', required: false, estimatedMinutes: 2, detailedDescription: '5-item burnout scale. Differentiates from depression.' },
  asrs: { id: 'asrs', label: 'ASRS ADHD Screening', description: 'WHO Adult ADHD Self-Report Scale (6-item)', required: false, estimatedMinutes: 2, detailedDescription: '6-item Part A screener for adult ADHD. ≥4 items in Often/Very often suggests referral. Common comorbidity with autism and sensory profiles.' },
  tas20: { id: 'tas20', label: 'TAS-20 Alexithymia', description: 'Toronto Alexithymia Scale', required: false, estimatedMinutes: 4, detailedDescription: '20-item measure of difficulty identifying and describing emotions. High in autism; affects interoception and emotional-body connection.' },
  ders16: { id: 'ders16', label: 'DERS-16 Emotional Regulation', description: 'Difficulties in Emotion Regulation Scale', required: false, estimatedMinutes: 3, detailedDescription: '16-item measure of emotion regulation difficulties. Central to sensory overwhelm, autism, trauma.' },
  minispin: { id: 'minispin', label: 'Mini-SPIN Social Anxiety', description: '3-item social phobia screening', required: false, estimatedMinutes: 1, detailedDescription: '3-item screen for social anxiety. ≥6 suggests possible social anxiety disorder. Distinct from GAD; common with autism.' },
  asq: { id: 'asq', label: 'ASQ Suicide Screening', description: 'Ask Suicide-Screening Questions', required: false, estimatedMinutes: 1, detailedDescription: '4-item NIMH suicide screen. Any "yes" triggers immediate assessment. Complements PHQ-9 item 9.' },
  sheehan: { id: 'sheehan', label: 'Sheehan Disability', description: 'Functional impairment scale', required: false, estimatedMinutes: 1, detailedDescription: '3-item measure of impairment in work, social life, family. ≥5 in any domain suggests significant impairment.' },
  dest: { id: 'dest', label: 'DES-T Dissociation', description: 'Dissociative Experiences Scale Taxon', required: false, estimatedMinutes: 3, detailedDescription: '8-item dissociation screen. ≥30 suggests possible pathological dissociation. Important for trauma.' },
  epworth: { id: 'epworth', label: 'Epworth Sleepiness', description: 'Daytime sleepiness', required: false, estimatedMinutes: 2, detailedDescription: '8-item daytime sleepiness scale. Complements ISI; ≥11 suggests excessive sleepiness.' },
  bps: { id: 'bps', label: 'Brief Perfectionism', description: '8-item perfectionism scale', required: false, estimatedMinutes: 2, detailedDescription: '8-item perfectionism measure. Common in anxiety, burnout, autism.' },
  rrs10: { id: 'rrs10', label: 'RRS-10 Rumination', description: 'Ruminative Response Scale', required: false, estimatedMinutes: 3, detailedDescription: '10-item rumination scale. Central to depression and anxiety.' },
  swls: { id: 'swls', label: 'SWLS Life Satisfaction', description: 'Satisfaction With Life Scale (5 items)', required: false, estimatedMinutes: 1, detailedDescription: 'Gold-standard 5-item global life satisfaction measure (Diener et al.). Higher scores reflect greater satisfaction.' },
  dass21: { id: 'dass21', label: 'DASS-21', description: 'Depression Anxiety Stress Scales', required: false, estimatedMinutes: 4, detailedDescription: '21-item self-report with three 7-item subscales; scores doubled to align with DASS-42 norms. Screening only.' },
  scoff: { id: 'scoff', label: 'SCOFF Eating', description: 'Eating disorder screen', required: false, estimatedMinutes: 1, detailedDescription: '5 mnemonic items; ≥2 positive suggests possible eating disorder — further assessment needed.' },
  auditc: { id: 'auditc', label: 'AUDIT-C Alcohol', description: 'Alcohol consumption screen', required: false, estimatedMinutes: 1, detailedDescription: '3-item alcohol screen. Use sex-specific cutoffs in practice (often ≥4 men, ≥3 women).' },
  cage: { id: 'cage', label: 'CAGE Alcohol', description: 'Classic alcohol screen', required: false, estimatedMinutes: 1, detailedDescription: '4 yes/no items; ≥2 suggests possible alcohol use disorder.' },
  stopbang: { id: 'stopbang', label: 'STOP-BANG', description: 'Sleep apnea risk', required: false, estimatedMinutes: 2, detailedDescription: '8-item obstructive sleep apnea risk tool. ≥5 = high risk for OSA.' },
  cesd20: {
    id: 'cesd20',
    label: 'CES-D Depression',
    description: 'Epidemiologic depression scale (20 items)',
    required: false,
    estimatedMinutes: 5,
    detailedDescription: 'NIMH CES-D: past-week frequency of depressive symptoms. Total 0–60; ≥16 is a common screening cutoff. Public-domain items; complements PHQ-9 in research settings.',
  },
  tipi: {
    id: 'tipi',
    label: 'TIPI (Big Five, brief)',
    description: 'Ten-Item Personality Inventory',
    required: false,
    estimatedMinutes: 2,
    detailedDescription: 'Very brief Big Five measure (Gosling et al.). Yields five 1–7 trait scores. For personality description, not diagnosis.',
  },
  pcptsd5: {
    id: 'pcptsd5',
    label: 'PC-PTSD-5',
    description: 'Primary care PTSD screen (DSM-5)',
    required: false,
    estimatedMinutes: 2,
    detailedDescription: 'VA/National Center for PTSD screen: trauma gate plus five past-month symptom items. Provisional positive when trauma endorsed and symptom sum ≥4. Screening only.',
  },
  audit10: {
    id: 'audit10',
    label: 'AUDIT (full)',
    description: 'WHO 10-item alcohol screen',
    required: false,
    estimatedMinutes: 3,
    detailedDescription: 'Full Alcohol Use Disorders Identification Test (WHO). Total 0–40; 8+ hazardous, 16+ harmful, 20+ suggests dependence — use clinical judgment. Extends AUDIT-C.',
  },
  minipip20: {
    id: 'minipip20',
    label: 'Mini-IPIP (Big Five)',
    description: '20-item IPIP-based personality measure',
    required: false,
    estimatedMinutes: 4,
    detailedDescription: 'Mini-IPIP (Donnellan et al.): five trait means (1–5) from International Personality Item Pool items. More reliable than 10-item TIPI; still descriptive, not diagnostic.',
  },
  phq15: {
    id: 'phq15',
    label: 'PHQ-15 (Somatic)',
    description: 'Somatic symptom severity',
    required: false,
    estimatedMinutes: 3,
    detailedDescription: 'PHQ-15: 15 physical symptoms over 4 weeks (0–2 each). Total 0–30; ≥10 and ≥15 are common moderate/high cutoffs. Same family as PHQ-9.',
  },
  pss10: {
    id: 'pss10',
    label: 'PSS-10 (Stress)',
    description: 'Full Perceived Stress Scale',
    required: false,
    estimatedMinutes: 2,
    detailedDescription: '10-item PSS (Cohen et al.): total 0–40 after reverse-scoring. Complements the 4-item PSS short form already in the battery.',
  },
} as const;

export type AssessmentId = keyof typeof ASSESSMENT_TYPES;

export const ASSESSMENT_IDS = Object.keys(ASSESSMENT_TYPES) as AssessmentId[];

/** Sensory + mood — editable in admin; not listed under standardized menu groups. */
export const CORE_ASSESSMENT_IDS: readonly AssessmentId[] = ['sensory', 'sentiment'];

/**
 * Non-core assessments grouped for select menus (admin questionnaire picker, battery picker).
 * Order within each group matches the overall battery order used elsewhere.
 */
export const STANDARDIZED_ASSESSMENT_MENU_GROUPS: { label: string; ids: readonly AssessmentId[] }[] = [
  {
    label: 'Mood, anxiety & general mental health',
    ids: [
      'phq9',
      'phq15',
      'phq2',
      'gad7',
      'gad2',
      'pss4',
      'pss10',
      'who5',
      'k10',
      'cesd20',
      'dass21',
      'rrs10',
      'swls',
      'rosenberg',
      'bps',
      'minispin',
      'sheehan',
    ],
  },
  {
    label: 'Personality (brief)',
    ids: ['tipi', 'minipip20'],
  },
  {
    label: 'Autism, ADHD & sensory-related',
    ids: ['aq10', 'catq', 'raads14', 'asrs', 'spsq10', 'overload', 'spq35', 'gsq30', 'aasp', 'spm2', 'hsps', 'intero', 'tas20'],
  },
  {
    label: 'Trauma, dissociation & resilience',
    ids: ['ace', 'pcptsd5', 'dest', 'ders16', 'cdrisc10'],
  },
  {
    label: 'Risk & safety',
    ids: ['asq'],
  },
  {
    label: 'Sleep',
    ids: ['isi', 'epworth', 'stopbang'],
  },
  {
    label: 'Substance use & eating',
    ids: ['scoff', 'auditc', 'audit10', 'cage'],
  },
  {
    label: 'Occupational stress',
    ids: ['burnout'],
  },
];

export const STANDARDIZED_ASSESSMENT_IDS: AssessmentId[] = STANDARDIZED_ASSESSMENT_MENU_GROUPS.flatMap((g) => [...g.ids]);

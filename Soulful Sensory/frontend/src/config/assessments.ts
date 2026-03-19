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
  pcl5: {
    id: 'pcl5',
    label: 'PCL-5 PTSD',
    description: 'PTSD Checklist for DSM-5',
    required: false,
    estimatedMinutes: 5,
    detailedDescription: '20-item PTSD symptom checklist aligned with DSM-5 criteria (intrusion, avoidance, negative alterations, arousal). Scores 0–80; cutoff ≥31 suggests probable PTSD. Triggers a clinical flag when threshold is met. Supports trauma assessment and treatment planning.',
  },
  ace: {
    id: 'ace',
    label: 'ACE Trauma',
    description: 'Adverse Childhood Experiences',
    required: false,
    estimatedMinutes: 3,
    detailedDescription: '10-item measure of adverse childhood experiences (abuse, neglect, household dysfunction). Scores 0–10; ≥4 indicates high ACE burden. Associated with increased health and mental health risks. Triggers a clinical flag; supports trauma-informed care planning.',
  },
  eq5d: {
    id: 'eq5d',
    label: 'EQ-5D-5L',
    description: 'Health-related quality of life',
    required: false,
    estimatedMinutes: 2,
    detailedDescription: '5-dimension health-related quality of life measure: mobility, self-care, usual activities, pain/discomfort, anxiety/depression. Each dimension rated 1–5 (no problems to extreme problems). Produces an index 0–100. Used for health economic evaluation and tracking quality of life over time.',
  },
} as const;

export type AssessmentId = keyof typeof ASSESSMENT_TYPES;

export const ASSESSMENT_IDS = Object.keys(ASSESSMENT_TYPES) as AssessmentId[];

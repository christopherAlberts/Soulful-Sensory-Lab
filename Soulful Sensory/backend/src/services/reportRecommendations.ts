/**
 * Generates detailed clinical recommendations, treatment suggestions, and next steps
 * based on sensory profile, mood, and standardized assessment scores.
 */

import type { ScoringResult } from './scoring';
import type { SentimentResult } from './pdfReport';

export interface ReportRecommendations {
  executiveSummary: string;
  keyStrengths: string[];
  concerns: string[];
  treatmentSuggestions: string[];
  nextSteps: string[];
  sensoryInterventions: string[];
  prioritizedRecommendations: string[];
  clinicalPriority?: number;  // 0-100, higher = more urgent
  clinicalPriorityLabel?: string;
}

const CATEGORY_LABELS: Record<string, string> = {
  VISUAL: 'Visual',
  AUDITORY: 'Auditory',
  TACTILE: 'Tactile',
  PROPRIOCEPTIVE: 'Proprioceptive',
  VESTIBULAR: 'Vestibular',
  OLFACTORY: 'Olfactory',
  GUSTATORY: 'Gustatory',
};

export function generateReportRecommendations(
  scores: ScoringResult,
  sentimentScores: SentimentResult | null,
  additionalScores: unknown
): ReportRecommendations {
  const strengths: string[] = [];
  const concerns: string[] = [];
  const treatments: string[] = [];
  const nextSteps: string[] = [];
  const sensoryInterventions: string[] = [];
  const prioritized: string[] = [];

  const quadrants = scores.sensoryQuadrants;
  const as = (additionalScores || {}) as Record<string, unknown>;
  const flags = as.clinicalFlags as { suicideRisk?: boolean; probablePtsd?: boolean; highAce?: boolean; combinedAnxietyDepression?: boolean } | undefined;

  // --- Executive summary components ---
  const summaryParts: string[] = [];

  // Sensory profile summary
  if (quadrants) {
    const d = quadrants.dominantQuadrant;
    if (d === 'balanced') {
      summaryParts.push('Sensory processing appears balanced across Dunn\'s quadrant model.');
      strengths.push('Balanced sensory processing with no dominant avoidance or sensitivity patterns.');
    } else {
      const quadrantDesc: Record<string, string> = {
        lowRegistration: 'low registration (may not notice sensory input readily)',
        sensationSeeking: 'sensation seeking (actively seeks sensory input)',
        sensorySensitivity: 'sensory sensitivity (notices input easily, may avoid)',
        sensationAvoiding: 'sensation avoiding (actively avoids sensory input)',
      };
      summaryParts.push(`Sensory profile shows a ${quadrantDesc[d] || d} pattern.`);
    }
  }

  // Mood summary (overallMood may be 1-5, 0-100, or 0-1 depending on source)
  if (sentimentScores) {
    const mood = sentimentScores.moodLabel.charAt(0).toUpperCase() + sentimentScores.moodLabel.slice(1);
    summaryParts.push(`Current mood: ${mood}.`);
    let m = sentimentScores.overallMood;
    if (m > 0 && m <= 1) m = m * 100;  // normalize 0-1 to 0-100
    const moodGood = m >= 60 || m >= 4;  // 0-100 scale or 1-5 scale
    const moodLow = (m < 40 && m > 1) || m <= 2;  // 0-100 or 1-5
    if (moodGood) {
      strengths.push(`Positive mood indicators (${mood.toLowerCase()}) from brief mood assessment.`);
    } else if (moodLow) {
      concerns.push(`Low mood reported; consider depression screening if not already completed.`);
    }
  }

  // Mental health summary
  const composite = as.compositeMentalHealth as { index?: number } | undefined;
  if (composite?.index != null) {
    const idx = composite.index;
    if (idx >= 70) {
      summaryParts.push('Overall mental health indicators are in a good range.');
      strengths.push(`Composite mental health index (${idx}/100) suggests good overall well-being.`);
    } else if (idx < 40) {
      summaryParts.push('Several mental health indicators suggest follow-up may be beneficial.');
      concerns.push(`Composite mental health index (${idx}/100) indicates areas for support.`);
    } else {
      summaryParts.push(`Composite mental health index: ${idx}/100.`);
    }
  }

  // --- Clinical flags (highest priority) ---
  if (flags?.suicideRisk) {
    concerns.push('PHQ-9 item 9 (suicidal ideation) endorsed — immediate suicide risk assessment required.');
    treatments.push('Immediate safety assessment; consider crisis intervention or emergency referral.');
    nextSteps.push('Conduct Columbia-Suicide Severity Rating Scale (C-SSRS) or equivalent; ensure safety plan in place.');
    prioritized.push('URGENT: Assess and address suicide risk before proceeding with other interventions.');
  }

  if (flags?.probablePtsd) {
    concerns.push('PCL-5 suggests probable PTSD — diagnostic assessment recommended.');
    treatments.push('Trauma-focused CBT (TF-CBT) or EMDR for PTSD; consider prolonged exposure or CPT.');
    treatments.push('Trauma-informed care principles; prioritize stabilization before trauma processing.');
    nextSteps.push('Refer for formal PTSD diagnostic assessment (e.g., CAPS-5) if not yet completed.');
    nextSteps.push('Assess readiness for trauma-focused treatment; consider phase-based approach.');
    prioritized.push('PTSD assessment and trauma-informed treatment planning.');
  }

  if (flags?.highAce) {
    concerns.push('High ACE score — trauma-informed, attachment-aware approach recommended.');
    treatments.push('Trauma-informed care: safety, trustworthiness, choice, collaboration, empowerment.');
    treatments.push('Consider therapies that address developmental trauma (e.g., sensorimotor, IFS).');
    nextSteps.push('Review trauma history in context of presenting concerns; avoid re-traumatization.');
    sensoryInterventions.push('Create predictable, low-stimulation environments; offer choice in sensory input.');
  }

  if (flags?.combinedAnxietyDepression) {
    concerns.push('Combined anxiety and depression — comprehensive treatment planning recommended.');
    treatments.push('Unified Protocol for Transdiagnostic Treatment of Emotional Disorders.');
    treatments.push('Consider combined CBT for depression and anxiety; behavioral activation + exposure.');
    nextSteps.push('Assess functional impairment; consider medication evaluation if symptoms are moderate-severe.');
  }

  // --- PHQ-9 (Depression) ---
  if (as.phq9) {
    const p = as.phq9 as { total: number };
    if (p.total >= 15) {
      concerns.push(`Moderate-severe depression (PHQ-9: ${p.total}/27).`);
      treatments.push('Evidence-based psychotherapy: CBT, behavioral activation, or IPT.');
      treatments.push('Consider medication evaluation (SSRI/SNRI) for moderate-severe depression.');
      nextSteps.push('Assess functional impairment and suicide risk; discuss treatment preferences.');
    } else if (p.total >= 10) {
      concerns.push(`Moderate depression (PHQ-9: ${p.total}/27).`);
      treatments.push('Behavioral activation; cognitive restructuring for negative thoughts.');
      treatments.push('Consider brief psychotherapy or medication depending on preference.');
      nextSteps.push('Schedule follow-up in 2–4 weeks to monitor response.');
    } else if (p.total >= 5) {
      treatments.push('Monitor symptoms; consider behavioral activation or problem-solving.');
      nextSteps.push('Reassess in 4–6 weeks; provide self-help resources if appropriate.');
    } else if (p.total < 5) {
      strengths.push('Minimal depression symptoms on PHQ-9.');
    }
  }

  // --- GAD-7 (Anxiety) ---
  if (as.gad7) {
    const g = as.gad7 as { total: number };
    if (g.total >= 15) {
      concerns.push(`Severe anxiety (GAD-7: ${g.total}/21).`);
      treatments.push('CBT for anxiety: cognitive restructuring, exposure, relaxation training.');
      treatments.push('Consider medication (SSRI, buspirone) for severe or persistent anxiety.');
      nextSteps.push('Assess avoidance patterns; develop exposure hierarchy.');
    } else if (g.total >= 10) {
      concerns.push(`Moderate anxiety (GAD-7: ${g.total}/21).`);
      treatments.push('CBT with exposure; worry management techniques.');
      nextSteps.push('Identify main worry domains; introduce behavioral experiments.');
    } else if (g.total >= 5) {
      treatments.push('Psychoeducation on anxiety; relaxation or mindfulness.');
      nextSteps.push('Monitor; consider brief intervention if symptoms persist.');
    } else {
      strengths.push('Minimal anxiety symptoms on GAD-7.');
    }
  }

  // --- PSS-4 (Stress) ---
  const pss4 = as.pss4 as { total: number } | undefined;
  if (pss4 && pss4.total >= 10) {
    concerns.push(`Elevated perceived stress (PSS-4: ${pss4.total}/16).`);
    treatments.push('Stress management: problem-solving, time management, relaxation techniques.');
    treatments.push('Mindfulness-based stress reduction (MBSR) or similar.');
    nextSteps.push('Identify key stressors; develop coping plan.');
  }

  // --- K10 (Distress) ---
  const k10 = as.k10 as { total: number } | undefined;
  if (k10 && k10.total >= 22) {
    concerns.push(`High psychological distress (K10: ${k10.total}/50).`);
    treatments.push('Structured psychological intervention; consider stepped care.');
    nextSteps.push('Assess for specific disorders (depression, anxiety); prioritize most impairing.');
  }

  // --- CD-RISC (Resilience) ---
  if (as.cdrisc10) {
    const c = as.cdrisc10 as { total: number };
    if (c.total >= 32) {
      strengths.push(`High resilience (CD-RISC-10: ${c.total}/40) — protective factor.`);
    } else if (c.total < 24) {
      concerns.push(`Lower resilience (CD-RISC-10: ${c.total}/40).`);
      treatments.push('Resilience-building: strengths identification, coping skills, social support.');
      nextSteps.push('Explore coping strategies; identify support systems.');
    }
  }

  // --- Rosenberg (Self-Esteem) ---
  const rosenberg = as.rosenberg as { total: number } | undefined;
  if (rosenberg && rosenberg.total < 18) {
    concerns.push(`Low self-esteem (Rosenberg: ${rosenberg.total}/30).`);
    treatments.push('Cognitive restructuring for self-critical thoughts; behavioral experiments.');
    treatments.push('Compassion-focused therapy or self-compassion practices.');
  }

  // --- WHO-5 (Well-being) ---
  const who5 = as.who5 as { index: number } | undefined;
  if (who5 && who5.index < 28) {
    concerns.push(`Low well-being (WHO-5: ${who5.index}/100).`);
    nextSteps.push('Assess daily functioning; identify activities that improve mood.');
  }

  // --- EQ-5D (Quality of Life) ---
  const eq5d = as.eq5d as { indexScore: number } | undefined;
  if (eq5d && eq5d.indexScore < 50) {
    concerns.push(`Reduced health-related quality of life (EQ-5D index: ${eq5d.indexScore}/100).`);
    nextSteps.push('Review which life domains are most affected; set functional goals.');
  }

  // --- Sensory-specific interventions based on quadrant ---
  if (quadrants) {
    const d = quadrants.dominantQuadrant;
    if (d === 'lowRegistration') {
      sensoryInterventions.push('Use stronger, more salient sensory input; consider alerting activities.');
      sensoryInterventions.push('Environmental cues and reminders; structured routines.');
      sensoryInterventions.push('Heavy work, movement breaks, or vibration to increase registration.');
    } else if (d === 'sensationSeeking') {
      sensoryInterventions.push('Provide opportunities for movement and sensory input throughout the day.');
      sensoryInterventions.push('Fidget tools, movement breaks, varied textures and activities.');
      sensoryInterventions.push('Channel seeking into purposeful activities (e.g., exercise, crafts).');
    } else if (d === 'sensorySensitivity') {
      sensoryInterventions.push('Reduce unnecessary sensory input; create calm, predictable environments.');
      sensoryInterventions.push('Offer control over lighting, sound, and tactile input.');
      sensoryInterventions.push('Gradual exposure to tolerated input; noise-cancelling or ear defenders if helpful.');
    } else if (d === 'sensationAvoiding') {
      sensoryInterventions.push('Respect avoidance; introduce new input gradually and with choice.');
      sensoryInterventions.push('Predictable routines; advance notice of sensory changes.');
      sensoryInterventions.push('Safe spaces for retreat; desensitization only when client is ready.');
    }
  }

  // --- Category-specific sensory suggestions (concrete interventions) ---
  const CATEGORY_INTERVENTIONS: Record<string, { avoidance: string[]; seeking: string[] }> = {
    AUDITORY: { avoidance: ['Noise-cancelling headphones or ear defenders', 'Quiet spaces; advance notice of loud events', 'Reduce background noise; offer breaks from sound'], seeking: ['Music, audiobooks, or preferred sounds', 'Structured listening activities'] },
    VISUAL: { avoidance: ['Reduce fluorescent lighting; dimmer switches', 'Avoid clutter; calm visual environment', 'Sunglasses or tinted lenses if helpful'], seeking: ['Visual schedules, charts', 'Structured visual input (art, nature)'] },
    TACTILE: { avoidance: ['Respect touch boundaries; ask before touching', 'Soft, preferred textures; avoid tags/rough fabrics', 'Gradual exposure to tolerated textures'], seeking: ['Fidget tools, textured objects', 'Hands-on activities, crafts'] },
    PROPRIOCEPTIVE: { avoidance: ['Gentle movement; avoid sudden changes', 'Predictable positioning and support'], seeking: ['Heavy work: pushing, pulling, carrying', 'Weighted blankets, compression garments', 'Movement breaks, exercise'] },
    VESTIBULAR: { avoidance: ['Gradual exposure to movement', 'Avoid sudden spins or fast changes', 'Stable seating; advance notice of movement'], seeking: ['Swinging, spinning (with tolerance)', 'Movement breaks, balance activities'] },
    OLFACTORY: { avoidance: ['Unscented products; avoid strong smells', 'Ventilation; control over scent exposure'], seeking: ['Preferred scents for calming or alerting', 'Aromatherapy if tolerated'] },
    GUSTATORY: { avoidance: ['Respect food preferences; no pressure', 'Gradual exposure if desired', 'Familiar, preferred textures and flavors'], seeking: ['Chewy or crunchy foods for regulation', 'Varied tastes if seeking'] },
  };
  const categories = scores.categories as Record<string, { seekingNormalized: number; avoidanceNormalized: number; interpretation: string }>;
  for (const [cat, s] of Object.entries(categories || {})) {
    const label = CATEGORY_LABELS[cat] || cat;
    const interventions = CATEGORY_INTERVENTIONS[cat];
    if (s.avoidanceNormalized >= 70 && interventions?.avoidance?.length) {
      sensoryInterventions.push(`${label} (high avoidance): ${interventions.avoidance[0]}. ${interventions.avoidance.slice(1, 2).join(' ')}`);
    } else if (s.avoidanceNormalized >= 70) {
      sensoryInterventions.push(`${label}: High avoidance — reduce intensity, offer choice, gradual exposure.`);
    }
    if (s.seekingNormalized >= 70 && interventions?.seeking?.length) {
      sensoryInterventions.push(`${label} (high seeking): ${interventions.seeking[0]}. ${interventions.seeking.slice(1, 2).join(' ')}`);
    } else if (s.seekingNormalized >= 70) {
      sensoryInterventions.push(`${label}: High seeking — provide structured input opportunities.`);
    }
  }

  // --- ISI (Insomnia) ---
  const isi = as.isi as { total: number } | undefined;
  if (isi && isi.total >= 15) {
    concerns.push(`Clinical insomnia (ISI: ${isi.total}/28).`);
    treatments.push('Sleep hygiene: consistent schedule, limit screens before bed, cool dark room.');
    sensoryInterventions.push('Sensory wind-down: dim lights, reduce noise, calming textures before sleep.');
  } else if (isi && isi.total >= 8) {
    sensoryInterventions.push('Subthreshold insomnia — consider sensory environment at bedtime.');
  }

  // --- Sensory overload ---
  const overload = as.overload as { total: number } | undefined;
  if (overload && overload.total >= 12) {
    concerns.push(`Frequent sensory overload reported (${overload.total}/20).`);
    sensoryInterventions.push('Environmental modifications: reduce stimuli, create recovery spaces.');
    sensoryInterventions.push('Schedule recovery time after busy environments.');
  }

  // --- Burnout ---
  const burnout = as.burnout as { total: number } | undefined;
  if (burnout && burnout.total >= 18) {
    concerns.push(`Elevated burnout indicators (${burnout.total}/30).`);
    treatments.push('Boundaries; stress management; differentiate burnout from depression.');
  }

  // --- AQ-10 / RAADS-14 / CAT-Q ---
  const aq10 = as.aq10 as { suggestReferral?: boolean } | undefined;
  const raads14 = as.raads14 as { suggestReferral?: boolean } | undefined;
  const catq = as.catq as { total: number } | undefined;
  if ((aq10?.suggestReferral || raads14?.suggestReferral) && quadrants) {
    nextSteps.push('Consider referral for autism assessment; sensory profile aligns with common autism patterns.');
  }
  if (catq && catq.total >= 100) {
    sensoryInterventions.push('High camouflaging (CAT-Q) — masking may increase sensory fatigue; support authentic self-expression.');
  }

  // --- Sensory–mental health correlation insights ---
  const correlation = as.sensoryMentalHealthCorrelation as { insights?: string[] } | undefined;
  if (correlation?.insights?.length) {
    for (const insight of correlation.insights) {
      sensoryInterventions.push(insight);
    }
  }

  // --- Build prioritized list (clinical first, then treatment, then sensory) ---
  if (prioritized.length === 0) {
    if (concerns.length > 0) {
      prioritized.push(...concerns.slice(0, 3));
    }
    if (treatments.length > 0) {
      prioritized.push(...treatments.slice(0, 3));
    }
    if (sensoryInterventions.length > 0) {
      prioritized.push(...sensoryInterventions.slice(0, 2));
    }
    if (nextSteps.length > 0) {
      prioritized.push(...nextSteps.slice(0, 2));
    }
  }
  if (prioritized.length === 0 && strengths.length > 0) {
    prioritized.push('Continue to monitor; current profile suggests stability.');
  }

  // --- Clinical priority score (0-100, higher = more urgent) ---
  let priorityScore = 0;
  if (flags?.suicideRisk) priorityScore += 40;
  else if (flags?.probablePtsd) priorityScore += 25;
  else if (flags?.highAce) priorityScore += 15;
  if (flags?.combinedAnxietyDepression) priorityScore += 20;
  const phq9 = as.phq9 as { total: number } | undefined;
  const gad7 = as.gad7 as { total: number } | undefined;
  if (phq9 && phq9.total >= 15) priorityScore += 15;
  if (gad7 && gad7.total >= 15) priorityScore += 15;
  if (overload && overload.total >= 12) priorityScore += 5;
  if (isi && isi.total >= 15) priorityScore += 5;
  priorityScore = Math.min(100, priorityScore);
  const priorityLabel = priorityScore >= 50 ? 'High' : priorityScore >= 25 ? 'Moderate' : 'Routine';

  // --- Deduplicate ---
  const unique = <T>(arr: T[]): T[] => [...new Set(arr)];

  const executiveSummary =
    summaryParts.length > 0
      ? summaryParts.join(' ')
      : 'This report summarizes sensory processing patterns and mental health indicators. Review findings and recommendations below.';

  return {
    executiveSummary,
    keyStrengths: unique(strengths),
    concerns: unique(concerns),
    treatmentSuggestions: unique(treatments),
    nextSteps: unique(nextSteps),
    sensoryInterventions: unique(sensoryInterventions),
    prioritizedRecommendations: unique(prioritized),
    clinicalPriority: priorityScore,
    clinicalPriorityLabel: priorityLabel,
  };
}

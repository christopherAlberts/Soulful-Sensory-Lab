/**
 * Generates detailed clinical recommendations, treatment suggestions, and next steps
 * based on sensory profile, mood, and standardized assessment scores.
 */

import type { ScoringResult } from './scoring';
import type { SentimentResult } from './pdfReport';
import type { BibliographyEntry } from './reportBibliography';
import { REPORT_ACADEMIC_REFERENCES } from './reportBibliography';
import { buildClinicalDiscussionParagraphs } from './clinicalDiscussionParagraphs';
import { type ClinicalStyle } from '../config/clinicalStyle';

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
  /** Per sensory system: scores, pattern label, and tailored clinical commentary */
  sensoryDomainAnalysis: string[];
  /** Instrument-level mental health summaries with scores */
  mentalHealthNarrative: string[];
  /** How sensory, mood, and standardized findings interact */
  clinicalSynthesis: string[];
  /** School/work/home/social implications */
  functionalImplications: string[];
  /** Reassessment windows and what to track */
  monitoringAndFollowUp: string[];
  /** Session-specific “how to read this report” notes (methodology + context). */
  reportEducationalNotes: string[];
  /** Paragraph-form clinical discussion with numbered in-text citations. */
  clinicalDiscussionParagraphs: string[];
  /** Numbered references matching [1]…[n] markers in clinicalDiscussionParagraphs. */
  academicReferenceList: BibliographyEntry[];
}

function applyStyleText(text: string, style: ClinicalStyle): string {
  if (!text) return text;
  if (style === 'plain_language') {
    return text
      .replace(/\belevated\b/gi, 'higher')
      .replace(/\bclinical assessment\b/gi, 'follow-up check')
      .replace(/\bprovisional\b/gi, 'possible')
      .replace(/\binterventions\b/gi, 'supports');
  }
  return text;
}

function withPrefix(text: string, prefix: string): string {
  if (!text) return text;
  return text.startsWith(prefix) ? text : `${prefix}${text}`;
}

function styleRecommendationLists(recs: ReportRecommendations, style: ClinicalStyle): ReportRecommendations {
  if (style === 'balanced') return recs;

  const out: ReportRecommendations = {
    ...recs,
    keyStrengths: recs.keyStrengths.map((x) => applyStyleText(x, style)),
    concerns: recs.concerns.map((x) => applyStyleText(x, style)),
    treatmentSuggestions: recs.treatmentSuggestions.map((x) => applyStyleText(x, style)),
    nextSteps: recs.nextSteps.map((x) => applyStyleText(x, style)),
    sensoryInterventions: recs.sensoryInterventions.map((x) => applyStyleText(x, style)),
    prioritizedRecommendations: recs.prioritizedRecommendations.map((x) => applyStyleText(x, style)),
    sensoryDomainAnalysis: recs.sensoryDomainAnalysis.map((x) => applyStyleText(x, style)),
    mentalHealthNarrative: recs.mentalHealthNarrative.map((x) => applyStyleText(x, style)),
    clinicalSynthesis: recs.clinicalSynthesis.map((x) => applyStyleText(x, style)),
    functionalImplications: recs.functionalImplications.map((x) => applyStyleText(x, style)),
    monitoringAndFollowUp: recs.monitoringAndFollowUp.map((x) => applyStyleText(x, style)),
    reportEducationalNotes: recs.reportEducationalNotes.map((x) => applyStyleText(x, style)),
    clinicalDiscussionParagraphs: recs.clinicalDiscussionParagraphs.map((x) => applyStyleText(x, style)),
  };

  if (style === 'professional') {
    out.executiveSummary = withPrefix(out.executiveSummary, 'Professional summary: ');
    out.concerns = out.concerns.map((x) => withPrefix(x, 'Clinical finding: '));
    out.treatmentSuggestions = out.treatmentSuggestions.map((x) => withPrefix(x, 'Recommended intervention: '));
    out.nextSteps = out.nextSteps.map((x) => withPrefix(x, 'Recommended action: '));
    return out;
  }

  if (style === 'conservative') {
    out.executiveSummary = withPrefix(out.executiveSummary, 'Conservative interpretation: ');
    out.concerns = out.concerns.map((x) => withPrefix(x, 'Potential concern: '));
    out.nextSteps = out.nextSteps.map((x) => withPrefix(x, 'Further clinical review: '));
    return out;
  }

  if (style === 'strengths_based') {
    out.executiveSummary = withPrefix(out.executiveSummary, 'Strengths-informed summary: ');
    out.concerns = out.concerns.map((x) => withPrefix(x, 'Area to support: '));
    if (!out.keyStrengths.some((x) => x.includes('strengths-forward care planning'))) {
      out.keyStrengths = [
        ...out.keyStrengths,
        'Use strengths-forward care planning while addressing concern areas.',
      ];
    }
    return out;
  }

  return out;
}

const CATEGORY_LABELS: Record<string, string> = {
  VISUAL: 'Visual',
  AUDITORY: 'Auditory',
  TACTILE: 'Tactile',
  PROPRIOCEPTIVE: 'Proprioceptive',
  VESTIBULAR: 'Vestibular',
  OLFACTORY: 'Olfactory',
  GUSTATORY: 'Gustatory',
  COMBINED_SENSORY_INPUT: 'Combined sensory input',
};

function sensoryPatternDetail(
  interpretation: string,
  seekingN: number,
  avoidN: number
): string {
  const bits: string[] = [];
  if (interpretation === 'Sensory Seeking') {
    bits.push(
      'Proactively schedule movement, deep pressure, and preferred sensory input—especially before demanding cognitive or social tasks.'
    );
    if (seekingN >= 80) {
      bits.push('Very high seeking suggests the system may need regular input to stay regulated, not only during meltdown or fatigue.');
    }
  } else if (interpretation === 'Sensory Avoiding') {
    bits.push('Prioritize choice, predictability, and gradual exposure; avoid “flooding” with intense input.');
    if (avoidN >= 75) {
      bits.push('Strong avoidance often co-occurs with anxiety or past negative sensory experiences; pair sensory plans with coping skills.');
    }
  } else if (interpretation === 'Mixed Profile') {
    bits.push(
      'Mixed seeking and avoidance may shift by context (home vs school vs work). Track settings where each pole dominates.'
    );
  } else if (interpretation === 'Under-responsive') {
    bits.push(
      'Lower reactivity can resemble disengagement; check for missed internal cues (pain, hunger, fatigue) and use clear, salient prompts.'
    );
  } else if (interpretation === 'Balanced') {
    bits.push('This domain is relatively balanced compared with extremes elsewhere; still note situational stressors.');
  }
  return bits.join(' ');
}

export function generateReportRecommendations(
  scores: ScoringResult,
  sentimentScores: SentimentResult | null,
  additionalScores: unknown,
  clinicalStyle: ClinicalStyle = 'balanced'
): ReportRecommendations {
  const strengths: string[] = [];
  const concerns: string[] = [];
  const treatments: string[] = [];
  const nextSteps: string[] = [];
  const sensoryInterventions: string[] = [];
  const prioritized: string[] = [];
  const sensoryDomainAnalysis: string[] = [];
  const mentalHealthNarrative: string[] = [];
  const clinicalSynthesis: string[] = [];
  const functionalImplications: string[] = [];
  const monitoringAndFollowUp: string[] = [];

  const quadrants = scores.sensoryQuadrants;
  const as = (additionalScores || {}) as Record<string, unknown>;
  const flags = as.clinicalFlags as { suicideRisk?: boolean; highAce?: boolean; combinedAnxietyDepression?: boolean; asqPositive?: boolean } | undefined;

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

  const catMap = scores.categories as Record<
    string,
    {
      seekingNormalized: number;
      avoidanceNormalized: number;
      seekingClassification: string;
      avoidanceClassification: string;
      interpretation: string;
    }
  >;
  const elevatedSensory = Object.entries(catMap || {}).filter(
    ([, s]) => s.seekingNormalized >= 70 || s.avoidanceNormalized >= 70
  );
  if (elevatedSensory.length >= 2) {
    summaryParts.push(
      `${elevatedSensory.length} sensory areas show marked seeking or avoidance (≥70% on at least one dimension); see detailed domain analysis below.`
    );
  } else if (elevatedSensory.length === 1) {
    const [c, s] = elevatedSensory[0];
    summaryParts.push(
      `${CATEGORY_LABELS[c] || c} is most pronounced (seeking ${s.seekingNormalized}%, avoidance ${s.avoidanceNormalized}%).`
    );
  }

  // --- Clinical flags (highest priority) ---
  if (flags?.suicideRisk) {
    const source = flags?.asqPositive ? 'ASQ' : 'PHQ-9 item 9';
    concerns.push(`${source} positive — immediate suicide risk assessment required.`);
    treatments.push('Immediate safety assessment; consider crisis intervention or emergency referral.');
    nextSteps.push('Conduct a structured suicide risk assessment per your protocol; ensure safety plan in place.');
    prioritized.push('URGENT: Assess and address suicide risk before proceeding with other interventions.');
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
    COMBINED_SENSORY_INPUT: { avoidance: ['Reduce multisensory load (noise, light, movement) in shared spaces', 'Use one-change-at-a-time transitions to prevent overload'], seeking: ['Pair regulating inputs (movement + deep pressure) in short planned blocks', 'Use multisensory activities with predictable structure and break points'] },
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

  const spq35 = as.spq35 as { total: number } | undefined;
  if (spq35 && spq35.total >= 25) {
    concerns.push(`Elevated basic sensory sensitivity (SPQ-35: ${spq35.total}/35).`);
    sensoryInterventions.push('SPQ-35 reflects perception thresholds; use alongside Dunn profile and overload items for planning graded exposure and recovery.');
  }
  const gsq30 = as.gsq30 as { total: number } | undefined;
  if (gsq30 && gsq30.total >= 60) {
    concerns.push(`Elevated GSQ-30 sensory reactivity burden (${gsq30.total}/120).`);
    sensoryInterventions.push('GSQ-30 suggests notable hyper/hypo sensory burden; map top triggers and recovery windows across the week.');
  }
  const aasp = as.aasp as { total: number } | undefined;
  if (aasp && aasp.total >= 36) {
    concerns.push(`AASP-style quadrant burden elevated (${aasp.total}/60).`);
    sensoryInterventions.push('AASP-style profile suggests quadrant-specific support needs; align routines to low registration/seeking/sensitivity/avoiding patterns.');
  }
  const spm2 = as.spm2 as { total: number } | undefined;
  if (spm2 && spm2.total >= 14) {
    concerns.push(`SPM-2-style functional sensory burden elevated (${spm2.total}/36).`);
    nextSteps.push('Review participation barriers linked to sensory load (work/school/home) and prioritize environmental adaptations.');
  }
  const hsps = as.hsps as { total: number } | undefined;
  if (hsps && hsps.total >= 42) {
    sensoryInterventions.push(`HSPS trait sensitivity is elevated (${hsps.total}/84); build proactive pacing, boundary setting, and decompression rituals.`);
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

  // --- ASRS (ADHD) ---
  const asrs = as.asrs as { suggestReferral?: boolean; total?: number } | undefined;
  if (asrs?.suggestReferral) {
    concerns.push('ASRS suggests possible ADHD — consider referral for ADHD assessment.');
    treatments.push('ADHD assessment; if diagnosed, consider behavioral strategies, environmental modifications, medication evaluation.');
    nextSteps.push('Assess for childhood onset; rule out other causes of inattention.');
    if (quadrants) {
      sensoryInterventions.push('ASRS positive with sensory profile — ADHD and sensory processing often overlap; consider combined approach.');
    }
  }

  // --- TAS-20 (Alexithymia) ---
  const tas20 = as.tas20 as { total?: number } | undefined;
  if (tas20 && (tas20.total ?? 0) >= 61) {
    concerns.push(`Elevated alexithymia (TAS-20: ${tas20.total}/100).`);
    treatments.push('Emotion identification work; interoception training; consider affect-focused therapy.');
    sensoryInterventions.push('High alexithymia may affect interoception — use concrete, body-based approaches to emotions.');
  }

  // --- DERS-16 (Emotional Regulation) ---
  const ders16 = as.ders16 as { total?: number } | undefined;
  if (ders16 && (ders16.total ?? 0) >= 48) {
    concerns.push(`Elevated emotion regulation difficulties (DERS-16: ${ders16.total}/80).`);
    treatments.push('DBT skills; emotion regulation training; distress tolerance.');
    nextSteps.push('Assess for emotion-driven behaviors; consider DBT or similar.');
  }

  // --- Mini-SPIN (Social Anxiety) ---
  const minispin = as.minispin as { suggestReferral?: boolean } | undefined;
  if (minispin?.suggestReferral) {
    concerns.push('Mini-SPIN suggests possible social anxiety disorder.');
    treatments.push('CBT for social anxiety; exposure hierarchy for feared situations.');
    nextSteps.push('Differentiate from generalized anxiety; consider exposure-based treatment.');
  }

  // --- Sheehan (Functional Impairment) ---
  const sheehan = as.sheehan as { significantImpairment?: boolean; work?: number; social?: number; family?: number } | undefined;
  if (sheehan?.significantImpairment) {
    concerns.push('Significant functional impairment reported (Sheehan).');
    nextSteps.push('Prioritize interventions that target most impaired domain; set functional goals.');
  }

  // --- DES-T (Dissociation) ---
  const dest = as.dest as { suggestReferral?: boolean } | undefined;
  if (dest?.suggestReferral) {
    concerns.push('DES-T suggests possible pathological dissociation.');
    treatments.push('Trauma-informed care; phase-based trauma treatment; avoid premature trauma processing.');
    sensoryInterventions.push('Dissociation may involve sensory alterations — grounding and sensory regulation first.');
  }

  // --- Epworth (Daytime Sleepiness) ---
  const epworth = as.epworth as { total?: number } | undefined;
  if (epworth && (epworth.total ?? 0) >= 11) {
    concerns.push(`Excessive daytime sleepiness (Epworth: ${epworth.total}/24).`);
    nextSteps.push('Consider sleep assessment; rule out sleep apnea, narcolepsy; differentiate from insomnia.');
  }

  // --- BPS (Perfectionism) ---
  const bps = as.bps as { total?: number } | undefined;
  if (bps && (bps.total ?? 0) >= 40) {
    treatments.push('Address perfectionism: cognitive restructuring, behavioral experiments, self-compassion.');
  }

  // --- RRS-10 (Rumination) ---
  const rrs10 = as.rrs10 as { total?: number } | undefined;
  if (rrs10 && (rrs10.total ?? 0) >= 25) {
    concerns.push(`Elevated rumination (RRS-10: ${rrs10.total}/40).`);
    treatments.push('Rumination-focused CBT; behavioral activation; mindfulness to interrupt rumination.');
  }

  const scoff = as.scoff as { positiveScreen?: boolean } | undefined;
  if (scoff?.positiveScreen) {
    concerns.push('SCOFF positive — possible eating disorder; sensitive clinical assessment recommended.');
  }
  const auditcRisk = as.auditc as { positiveScreen?: boolean; total?: number } | undefined;
  if (auditcRisk?.positiveScreen) {
    concerns.push(`AUDIT-C ${auditcRisk.total}/12 at or above common cutoff — further alcohol assessment.`);
  }
  const cage = as.cage as { positiveScreen?: boolean } | undefined;
  if (cage?.positiveScreen) concerns.push('CAGE positive — review alcohol use with clinician.');
  const sb = as.stopbang as { highRisk?: boolean; total?: number } | undefined;
  if (sb?.highRisk) {
    concerns.push(`STOP-BANG ${sb.total}/8 — high OSA risk; consider sleep study.`);
    nextSteps.push('Discuss sleep apnea screening with primary care or sleep medicine.');
  }
  const cesd = as.cesd20 as { elevated?: boolean; total?: number } | undefined;
  if (cesd?.elevated) {
    concerns.push(`CES-D ${cesd.total}/60 at or above common screening cutoff — follow up on mood.`);
  }
  const pcptsd = as.pcptsd5 as { provisionalPtsd?: boolean } | undefined;
  if (pcptsd?.provisionalPtsd) {
    concerns.push('PC-PTSD-5 provisional positive — consider structured PTSD assessment.');
    nextSteps.push('Discuss trauma-informed evaluation or referral for PTSD screening.');
  }
  const auditFull = as.audit10 as { zone?: string; total?: number } | undefined;
  if (auditFull && auditFull.zone !== 'low') {
    concerns.push(`AUDIT (full) ${auditFull.total}/40 (${auditFull.zone}) — alcohol-related follow-up recommended.`);
  }
  const phq15s = as.phq15 as { total?: number; interpretation?: string } | undefined;
  if (phq15s && (phq15s.total ?? 0) >= 10) {
    concerns.push(`PHQ-15 somatic score ${phq15s.total}/30 elevated — consider medical and behavioral assessment of somatic symptoms.`);
  }
  const pss10s = as.pss10 as { total?: number; interpretation?: string } | undefined;
  if (pss10s && (pss10s.total ?? 0) >= 14) {
    concerns.push(`Perceived stress (PSS-10: ${pss10s.total}/40) suggests elevated stress — consider coping supports and stress reduction.`);
  }
  const dass = as.dass21 as { depression?: number; anxiety?: number; stress?: number } | undefined;
  if (dass && (dass.depression ?? 0) >= 14) concerns.push(`DASS-21 depression subscale elevated (${dass.depression}/42 doubled).`);
  if (dass && (dass.anxiety ?? 0) >= 10) concerns.push(`DASS-21 anxiety subscale elevated (${dass.anxiety}/42 doubled).`);
  if (dass && (dass.stress ?? 0) >= 19) concerns.push(`DASS-21 stress subscale elevated (${dass.stress}/42 doubled).`);

  // --- Sensory–mental health correlation insights ---
  const correlation = as.sensoryMentalHealthCorrelation as { insights?: string[]; summary?: string } | undefined;
  if (correlation?.insights?.length) {
    for (const insight of correlation.insights) {
      sensoryInterventions.push(insight);
    }
  }

  // --- Rich per-domain sensory analysis ---
  for (const [cat, s] of Object.entries(catMap || {})) {
    const label = CATEGORY_LABELS[cat] || cat;
    const detail = sensoryPatternDetail(s.interpretation, s.seekingNormalized, s.avoidanceNormalized);
    sensoryDomainAnalysis.push(
      `${label}: Seeking ${s.seekingNormalized}% (${s.seekingClassification.toLowerCase()}), avoidance ${s.avoidanceNormalized}% (${s.avoidanceClassification.toLowerCase()}). ` +
        `Pattern: “${s.interpretation}”. ${detail}`
    );
  }

  if (quadrants) {
    clinicalSynthesis.push(
      `Dunn quadrant emphasis scores (0–100, relative weighting): low registration ${quadrants.lowRegistration}, sensation seeking ${quadrants.sensationSeeking}, ` +
        `sensory sensitivity ${quadrants.sensorySensitivity}, sensation avoiding ${quadrants.sensationAvoiding}. ` +
        `Dominant pattern: ${quadrants.dominantQuadrant}. The second-highest quadrant still informs day-to-day needs—review all four, not only the top value.`
    );
  }

  // --- Mental health: instrument narratives with scores ---
  const phq9d = as.phq9 as { total: number; interpretationText?: string } | undefined;
  if (phq9d) {
    mentalHealthNarrative.push(`PHQ-9 (depression): ${phq9d.total}/27 — ${phq9d.interpretationText || 'See score interpretation in detailed results.'}`);
  }
  const gad7d = as.gad7 as { total: number; interpretationText?: string } | undefined;
  if (gad7d) {
    mentalHealthNarrative.push(`GAD-7 (anxiety): ${gad7d.total}/21 — ${gad7d.interpretationText || 'See score interpretation.'}`);
  }
  const pss4d = as.pss4 as { total: number; interpretationText?: string } | undefined;
  if (pss4d) {
    mentalHealthNarrative.push(`PSS-4 (stress): ${pss4d.total}/16 — ${pss4d.interpretationText || ''}`);
  }
  const who5d = as.who5 as { index: number; interpretationText?: string } | undefined;
  if (who5d) {
    mentalHealthNarrative.push(`WHO-5 (well-being index): ${who5d.index}/100 — ${who5d.interpretationText || ''}`);
  }
  const k10d = as.k10 as { total: number; interpretationText?: string } | undefined;
  if (k10d) {
    mentalHealthNarrative.push(`K10 (psychological distress): ${k10d.total}/50 — ${k10d.interpretationText || ''}`);
  }
  const cdrd = as.cdrisc10 as { total: number; interpretationText?: string } | undefined;
  if (cdrd) {
    mentalHealthNarrative.push(`CD-RISC-10 (resilience): ${cdrd.total}/40 — ${cdrd.interpretationText || ''}`);
  }
  const rosd = as.rosenberg as { total: number; interpretationText?: string } | undefined;
  if (rosd) {
    mentalHealthNarrative.push(`Rosenberg self-esteem: ${rosd.total}/30 — ${rosd.interpretationText || ''}`);
  }
  const aced = as.ace as { total: number; interpretationText?: string } | undefined;
  if (aced) {
    mentalHealthNarrative.push(`ACE (adverse childhood experiences): ${aced.total}/10 — ${aced.interpretationText || ''}`);
  }
  const isid = as.isi as { total: number; interpretationText?: string } | undefined;
  if (isid) {
    mentalHealthNarrative.push(`ISI (insomnia): ${isid.total}/28 — ${isid.interpretationText || ''}`);
  }
  const phq2d = as.phq2 as { total: number; interpretationText?: string } | undefined;
  if (phq2d) {
    mentalHealthNarrative.push(`PHQ-2 (brief depression screen): ${phq2d.total}/6 — ${phq2d.interpretationText || ''}`);
  }
  const gad2d = as.gad2 as { total: number; interpretationText?: string } | undefined;
  if (gad2d) {
    mentalHealthNarrative.push(`GAD-2 (brief anxiety screen): ${gad2d.total}/6 — ${gad2d.interpretationText || ''}`);
  }
  const catqd = as.catq as { total: number; interpretationText?: string } | undefined;
  if (catqd) {
    mentalHealthNarrative.push(`CAT-Q (camouflaging): total ${catqd.total} — ${catqd.interpretationText || ''}`);
  }
  const raad = as.raads14 as { total: number; interpretationText?: string } | undefined;
  if (raad) {
    mentalHealthNarrative.push(`RAADS-14: ${raad.total}/42 — ${raad.interpretationText || ''}`);
  }
  const spsd = as.spsq10 as { total: number; interpretationText?: string } | undefined;
  if (spsd) {
    mentalHealthNarrative.push(`SPSQ-10 (sensory sensitivity questionnaire): ${spsd.total}/60 — ${spsd.interpretationText || ''}`);
  }
  const ovld = as.overload as { total: number; interpretationText?: string } | undefined;
  if (ovld) {
    mentalHealthNarrative.push(`Sensory overload scale: ${ovld.total}/20 — ${ovld.interpretationText || ''}`);
  }
  const spq35d = as.spq35 as { total: number; interpretationText?: string } | undefined;
  if (spq35d) {
    mentalHealthNarrative.push(`SPQ-35 (Sensory Perception Quotient, short form): ${spq35d.total}/35 — ${spq35d.interpretationText || ''}`);
  }
  const gsq30d = as.gsq30 as { total: number; interpretationText?: string } | undefined;
  if (gsq30d) {
    mentalHealthNarrative.push(`GSQ-30 (sensory reactivity): ${gsq30d.total}/120 — ${gsq30d.interpretationText || ''}`);
  }
  const aaspd = as.aasp as { total: number; interpretationText?: string } | undefined;
  if (aaspd) {
    mentalHealthNarrative.push(`AASP-style sensory profile: ${aaspd.total}/60 — ${aaspd.interpretationText || ''}`);
  }
  const spm2d = as.spm2 as { total: number; interpretationText?: string } | undefined;
  if (spm2d) {
    mentalHealthNarrative.push(`SPM-2-style functional sensory screen: ${spm2d.total}/36 — ${spm2d.interpretationText || ''}`);
  }
  const hspsd = as.hsps as { total: number; interpretationText?: string } | undefined;
  if (hspsd) {
    mentalHealthNarrative.push(`HSPS (trait sensitivity): ${hspsd.total}/84 — ${hspsd.interpretationText || ''}`);
  }
  const intd = as.intero as { total: number; interpretationText?: string } | undefined;
  if (intd) {
    mentalHealthNarrative.push(`Interoception brief scale: ${intd.total}/30 — ${intd.interpretationText || ''}`);
  }
  const burd = as.burnout as { total: number; interpretationText?: string } | undefined;
  if (burd) {
    mentalHealthNarrative.push(`Burnout brief: ${burd.total}/30 — ${burd.interpretationText || ''}`);
  }
  const asrsd = as.asrs as { interpretationText?: string } | undefined;
  if (asrsd?.interpretationText) {
    mentalHealthNarrative.push(`ASRS (ADHD screen): ${asrsd.interpretationText}`);
  }
  const compd = as.compositeMentalHealth as { index: number; components: string[]; interpretation?: string } | undefined;
  if (compd) {
    mentalHealthNarrative.push(
      `Composite mental health index: ${compd.index}/100 (higher = better snapshot across ${compd.components.join(', ')}). ${compd.interpretation || ''}`
    );
  }

  // --- Cross-domain clinical synthesis ---
  const g7 = (as.gad7 as { total?: number } | undefined)?.total;
  const p9 = (as.phq9 as { total?: number } | undefined)?.total;
  const w5 = (as.who5 as { index?: number } | undefined)?.index;
  const ov = (as.overload as { total?: number } | undefined)?.total;
  const vis = catMap?.VISUAL;
  const audCat = catMap?.AUDITORY;
  const tac = catMap?.TACTILE;

  if (audCat && audCat.avoidanceNormalized >= 60 && g7 != null && g7 >= 8) {
    clinicalSynthesis.push(
      'Auditory avoidance is elevated alongside meaningful anxiety scores. Sound sensitivity and worry often interact: reducing unpredictable noise, using graded sound exposure, and standard anxiety skills (breathing, cognitive restructuring) can be combined.'
    );
  }
  if (vis && vis.avoidanceNormalized >= 65 && p9 != null && p9 >= 8) {
    clinicalSynthesis.push(
      'Visual avoidance with higher depression scores may reflect overwhelm in bright, busy, or cluttered environments. Dim lighting, visual simplicity, and behavioral activation in tolerable settings can complement sensory adjustments.'
    );
  }
  if (quadrants?.dominantQuadrant === 'sensationAvoiding' && p9 != null && p9 >= 10) {
    clinicalSynthesis.push(
      'A sensation-avoiding sensory profile with moderate-or-higher depression suggests prioritizing safety, predictability, and low-demand environments before pushing exposure-heavy protocols.'
    );
  }
  if (quadrants?.dominantQuadrant === 'sensationSeeking' && sentimentScores) {
    let om = sentimentScores.overallMood;
    if (om > 0 && om <= 1) om *= 100;
    if ((om < 45 && om > 2) || om <= 2) {
      clinicalSynthesis.push(
        'High sensory seeking paired with low mood may indicate “crash” after overstimulation or under-stimulation—track timing of seeking behaviors relative to mood dips.'
      );
    }
  }
  if (w5 != null && w5 < 40 && ov != null && ov >= 8) {
    clinicalSynthesis.push(
      'Low WHO-5 well-being together with elevated sensory overload suggests targeting environmental load (sensory “diet”) alongside mood and activity scheduling.'
    );
  }
  if (spsd && spsd.total >= 36 && quadrants?.dominantQuadrant === 'sensorySensitivity') {
    clinicalSynthesis.push(
      'SPSQ-10 and Dunn sensory sensitivity quadrant align: the person likely registers subtle input strongly—interventions should emphasize control, pacing, and recovery after high-input settings.'
    );
  }
  const spq35tot = (as.spq35 as { total?: number } | undefined)?.total;
  if (spq35tot != null && spq35tot >= 25 && spsd && spsd.total >= 36) {
    clinicalSynthesis.push(
      'SPQ-35 and SPSQ-10 both suggest heightened sensory reactivity—cross-check with environment-specific triggers and recovery needs.'
    );
  }
  const gsqTotal = (as.gsq30 as { total?: number } | undefined)?.total;
  if (gsqTotal != null && gsqTotal >= 60 && ov != null && ov >= 8) {
    clinicalSynthesis.push(
      'GSQ-30 and overload scores both suggest high sensory burden; prioritize proactive pacing and environment-first regulation strategies.'
    );
  }
  if (intd && intd.total < 15 && p9 != null && p9 >= 5) {
    clinicalSynthesis.push(
      'Lower interoceptive scores with depressive symptoms may make it harder to notice hunger, fatigue, or tension until severe. Concrete body check-ins and scheduling basics (meals, sleep) support both tracks.'
    );
  }
  if (cdrd && cdrd.total >= 28 && concerns.length > 2) {
    clinicalSynthesis.push(
      'Despite several concerns, resilience scores are relatively strong—a protective factor. Leverage existing coping and support while addressing highest-priority risks first.'
    );
  }
  if (correlation?.summary) {
    clinicalSynthesis.push(`Integrated sensory–mental health note: ${correlation.summary}`);
  }
  if (tac && tac.seekingNormalized >= 70 && (as.aq10 as { suggestReferral?: boolean } | undefined)?.suggestReferral) {
    clinicalSynthesis.push(
      'High tactile seeking with autism-screening referral flags is common; occupational therapy and autism-informed sensory planning may complement diagnostic clarification.'
    );
  }

  // --- Functional implications ---
  if (quadrants?.dominantQuadrant === 'lowRegistration') {
    functionalImplications.push(
      'School/work: May miss verbal instructions or environmental cues—prefer written summaries, check-ins, and seating that increases alertness (proximity, movement options).'
    );
  }
  if (quadrants?.dominantQuadrant === 'sensationAvoiding' || (audCat && audCat.avoidanceNormalized >= 65)) {
    functionalImplications.push(
      'Open-plan offices, cafeterias, and transit can be disproportionately draining. Where possible, negotiate quiet breaks, remote or hybrid options, or noise control.'
    );
  }
  if (quadrants?.dominantQuadrant === 'sensationSeeking') {
    functionalImplications.push(
      'Long periods of stillness (lectures, desk work) may reduce regulation—build in movement, standing breaks, or fidget tools consistent with setting rules.'
    );
  }
  if (p9 != null && p9 >= 10) {
    functionalImplications.push(
      'Depression at this level often affects concentration, initiation, and stamina. Smaller task chunks, flexible deadlines where appropriate, and reducing simultaneous sensory + cognitive load can help.'
    );
  }
  if (g7 != null && g7 >= 10) {
    functionalImplications.push(
      'Anxiety may drive avoidance of places with sensory triggers; pair gradual exposure plans with workplace or school accommodations rather than relying on avoidance alone.'
    );
  }
  if (isid && isid.total >= 15) {
    functionalImplications.push(
      'Clinical insomnia worsens sensory tolerance and mood the next day—treating sleep is a high-leverage target for daytime functioning.'
    );
  }

  // --- Monitoring & follow-up ---
  if (flags?.suicideRisk) {
    monitoringAndFollowUp.push('Safety: Reassess within 24–72 hours or per your protocol; document disposition and supports.');
  } else if (p9 != null && p9 >= 15 || g7 != null && g7 >= 15) {
    monitoringAndFollowUp.push('Re-check PHQ-9/GAD-9 (or full versions) in 2–4 weeks after starting any intervention, or sooner if worsening.');
  } else if (p9 != null && p9 >= 5 || g7 != null && g7 >= 5) {
    monitoringAndFollowUp.push('Mild symptoms: monitor every 4–6 weeks; brief check-ins beat annual-only review for early change detection.');
  }
  if (elevatedSensory.length > 0) {
    monitoringAndFollowUp.push(
      'Sensory profile: Re-administer or spot-check after major life changes (new job, injury, medication change) or every 3–6 months if actively adjusting accommodations.'
    );
  }
  if (!flags?.suicideRisk && (p9 == null || p9 < 5) && (g7 == null || g7 < 5) && elevatedSensory.length === 0) {
    monitoringAndFollowUp.push('Overall pattern is relatively stable on this snapshot; still schedule a routine follow-up to confirm trends over time.');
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
  if (flags?.suicideRisk) priorityScore += 40;  // PHQ-9 item 9 or ASQ
  else if (flags?.highAce) priorityScore += 15;
  if (flags?.combinedAnxietyDepression) priorityScore += 20;
  const phq9 = as.phq9 as { total: number } | undefined;
  const gad7 = as.gad7 as { total: number } | undefined;
  if (phq9 && phq9.total >= 15) priorityScore += 15;
  if (gad7 && gad7.total >= 15) priorityScore += 15;
  if (overload && overload.total >= 12) priorityScore += 5;
  if (spq35 && spq35.total >= 25) priorityScore += 3;
  if (gsq30 && gsq30.total >= 60) priorityScore += 4;
  if (spm2 && spm2.total >= 24) priorityScore += 4;
  if (isi && isi.total >= 15) priorityScore += 5;
  priorityScore = Math.min(100, priorityScore);
  const priorityLabel = priorityScore >= 50 ? 'High' : priorityScore >= 25 ? 'Moderate' : 'Routine';

  // --- Deduplicate ---
  const unique = <T>(arr: T[]): T[] => [...new Set(arr)];

  const executiveSummary =
    summaryParts.length > 0
      ? summaryParts.join(' ')
      : 'This report summarizes sensory processing patterns and mental health indicators. Review findings and recommendations below.';

  // --- Report reading guide (always present; complements “Understanding scores” on the web) ---
  const reportEducationalNotes: string[] = [
    'This document is a structured snapshot from one questionnaire session. It does not replace history, observation, or clinical judgment.',
    'Sensory seeking and avoidance are each scored 0–100% within this battery. A high score on both in the same category indicates a mixed pattern for that system.',
    'Dunn-style quadrant scores describe relative emphasis across four patterns (low registration, seeking, sensitivity, avoiding). The dominant quadrant is a summary label; subdominant quadrants still matter for planning.',
    'Standardized screeners (e.g. PHQ-9, GAD-7) indicate severity ranges for follow-up—they are not diagnoses on their own.',
    'When a composite mental health index appears, it combines the instruments that were actually completed in this session; missing forms are not assumed to be “normal.”',
    'Item-level “responses and scoring trail” (when available) is the strongest way to explain why a total score changed or to discuss results with the patient.',
    'Environmental factors (sleep, illness, new medication, acute stress) can shift both sensory tolerance and mood scores; interpret alongside context.',
    'If results surprise you, prioritize safety flags first, then re-check data entry, then compare to an earlier report when one exists.',
  ];
  if (quadrants) {
    reportEducationalNotes.push(
      `This session’s quadrant values: low registration ${quadrants.lowRegistration}, sensation seeking ${quadrants.sensationSeeking}, sensory sensitivity ${quadrants.sensorySensitivity}, sensation avoiding ${quadrants.sensationAvoiding} (0–100 weighting within this report).`
    );
  }
  const nStd = Object.entries(as).filter(
    ([k, v]) =>
      !['clinicalFlags', 'compositeMentalHealth', 'sensoryMentalHealthCorrelation'].includes(k) &&
      v != null &&
      typeof v === 'object' &&
      !Array.isArray(v)
  ).length;
  if (nStd > 0) {
    reportEducationalNotes.push(
      `${nStd} standardized or supplemental scale block(s) contributed to this report. Each has published cutoffs in the detailed assessments section.`
    );
  }

  const clinicalDiscussionParagraphs = buildClinicalDiscussionParagraphs({
    scores,
    sentimentScores,
    additionalScores: as,
  });

  const base: ReportRecommendations = {
    executiveSummary,
    keyStrengths: unique(strengths),
    concerns: unique(concerns),
    treatmentSuggestions: unique(treatments),
    nextSteps: unique(nextSteps),
    sensoryInterventions: unique(sensoryInterventions),
    prioritizedRecommendations: unique(prioritized),
    clinicalPriority: priorityScore,
    clinicalPriorityLabel: priorityLabel,
    sensoryDomainAnalysis: unique(sensoryDomainAnalysis),
    mentalHealthNarrative: mentalHealthNarrative.filter((s) => s.trim().length > 0),
    clinicalSynthesis: unique(clinicalSynthesis),
    functionalImplications: unique(functionalImplications),
    monitoringAndFollowUp: unique(monitoringAndFollowUp),
    reportEducationalNotes,
    clinicalDiscussionParagraphs,
    academicReferenceList: REPORT_ACADEMIC_REFERENCES,
  };

  return styleRecommendationLists(base, clinicalStyle);
}

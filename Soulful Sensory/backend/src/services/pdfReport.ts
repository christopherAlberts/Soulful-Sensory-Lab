import PDFDocument from 'pdfkit';
import { SensoryCategory } from '@prisma/client';
import { ASSESSMENT_TYPES } from '../config/assessments';
import { ScoringResult, SensoryQuadrantScores } from './scoring';
import type { ReportRecommendations } from './reportRecommendations';
import type { ReportIntegrationInsights } from './integrations/types';

export interface PDFReportMeta {
  assessmentsIncluded?: string[];
  questionnaireCompletedAt?: string | null;
  integrationInsights?: ReportIntegrationInsights | null;
}

function formatAssessmentBattery(ids: string[] | undefined): string {
  if (!ids?.length) return '';
  return ids
    .map((id) => (ASSESSMENT_TYPES as Record<string, { label: string }>)[id]?.label || id)
    .join(', ');
}

const CATEGORY_LABELS: Record<SensoryCategory, string> = {
  VISUAL: 'Visual',
  AUDITORY: 'Auditory',
  TACTILE: 'Tactile',
  PROPRIOCEPTIVE: 'Proprioceptive',
  VESTIBULAR: 'Vestibular',
  OLFACTORY: 'Olfactory',
  GUSTATORY: 'Gustatory',
  COMBINED_SENSORY_INPUT: 'Combined sensory input',
};

const COLORS = {
  primary: '#14b8a6',
  secondary: '#2dd4bf',
  seeking: '#0d9488',
  avoidance: '#b91c1c',
  text: '#333',
  light: '#f8faf9',
};

const CATEGORY_ORDER: SensoryCategory[] = [
  'VISUAL', 'AUDITORY', 'TACTILE', 'PROPRIOCEPTIVE', 'VESTIBULAR', 'OLFACTORY', 'GUSTATORY', 'COMBINED_SENSORY_INPUT',
];

function deg2rad(deg: number): number {
  return (deg * Math.PI) / 180;
}

export interface SentimentResult {
  depressionScore: number;
  overallMood: number;
  interpretation: string;
  moodLabel: string;
  summary: string;
}

export interface AdditionalScores {
  phq9?: { total: number; interpretation: string; interpretationText: string; clinicalFlags?: string[] };
  gad7?: { total: number; interpretation: string; interpretationText: string };
  pss4?: { total: number; interpretation: string; interpretationText: string };
  who5?: { rawTotal: number; index: number; interpretation: string; interpretationText: string };
  k10?: { total: number; interpretation: string; interpretationText: string };
  cdrisc10?: { total: number; interpretation: string; interpretationText: string };
  rosenberg?: { total: number; interpretation: string; interpretationText: string };
  ace?: { total: number; interpretation: string; interpretationText: string };
  aq10?: { total: number; interpretation: string; interpretationText: string; suggestReferral?: boolean };
  isi?: { total: number; interpretation: string; interpretationText: string };
  phq2?: { total: number; interpretation: string; interpretationText: string };
  gad2?: { total: number; interpretation: string; interpretationText: string };
  catq?: { total: number; compensation: number; masking: number; assimilation: number; interpretation: string; interpretationText: string };
  raads14?: { total: number; interpretation: string; interpretationText: string; suggestReferral?: boolean };
  spsq10?: { total: number; interpretation: string; interpretationText: string };
  overload?: { total: number; interpretation: string; interpretationText: string };
  spq35?: { total: number; interpretation: string; interpretationText: string };
  gsq30?: { total: number; interpretation: string; interpretationText: string };
  aasp?: { total: number; interpretation: string; interpretationText: string };
  spm2?: { total: number; interpretation: string; interpretationText: string };
  hsps?: { total: number; interpretation: string; interpretationText: string };
  intero?: { total: number; interpretation: string; interpretationText: string };
  burnout?: { total: number; interpretation: string; interpretationText: string };
  asrs?: { total: number; interpretation: string; interpretationText: string; suggestReferral?: boolean };
  tas20?: { total: number; interpretation: string; interpretationText: string };
  ders16?: { total: number; interpretation: string; interpretationText: string };
  minispin?: { total: number; interpretation: string; interpretationText: string; suggestReferral?: boolean };
  asq?: { total: number; interpretation: string; interpretationText: string; positiveScreen?: boolean };
  sheehan?: { total: number; interpretation: string; interpretationText: string };
  dest?: { total: number; interpretation: string; interpretationText: string; suggestReferral?: boolean };
  epworth?: { total: number; interpretation: string; interpretationText: string };
  bps?: { total: number; interpretation: string; interpretationText: string };
  rrs10?: { total: number; interpretation: string; interpretationText: string };
  swls?: { total: number; interpretation: string; interpretationText: string };
  dass21?: { depression: number; anxiety: number; stress: number; interpretation: string; interpretationText: string };
  scoff?: { totalYes: number; positiveScreen: boolean; interpretation: string; interpretationText: string };
  auditc?: { total: number; positiveScreen: boolean; interpretation: string; interpretationText: string };
  cage?: { totalYes: number; positiveScreen: boolean; interpretation: string; interpretationText: string };
  stopbang?: { total: number; highRisk: boolean; interpretation: string; interpretationText: string };
  cesd20?: { total: number; elevated: boolean; interpretation: string; interpretationText: string };
  tipi?: { interpretationText: string };
  pcptsd5?: { provisionalPtsd: boolean; symptomSum: number | null; interpretationText: string };
  audit10?: { total: number; zone: string; interpretationText: string };
  minipip20?: { interpretationText: string };
  phq15?: { total: number; interpretationText: string };
  pss10?: { total: number; interpretationText: string };
  clinicalFlags?: {
    suicideRisk?: boolean;
    highAce?: boolean;
    combinedAnxietyDepression?: boolean;
    provisionalPtsdScreen?: boolean;
  };
  compositeMentalHealth?: { index: number; components: string[]; interpretation: string };
  sensoryMentalHealthCorrelation?: { insights: string[]; summary: string };
}

export function generatePDF(
  patientName: string,
  testDate: string,
  scores: ScoringResult,
  therapistNotes?: string,
  sentimentScores?: SentimentResult | null,
  additionalScores?: AdditionalScores | null,
  recommendations?: ReportRecommendations | null,
  meta?: PDFReportMeta | null
): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({ margin: 50, size: 'A4' });
    const chunks: Buffer[] = [];
    doc.on('data', (chunk) => chunks.push(chunk));
    doc.on('end', () => resolve(Buffer.concat(chunks)));
    doc.on('error', reject);

    doc.fontSize(24).fillColor(COLORS.primary).text('Soulful Sensory Lab', { align: 'center' });
    doc.moveDown(0.5);
    doc.fontSize(14).fillColor(COLORS.text).text('Sensory Profile Report', { align: 'center' });
    doc.moveDown(2);

    doc.fontSize(12).fillColor(COLORS.text);
    doc.text(`Patient: ${patientName}`);
    doc.text(`Test Date: ${testDate}`);
    if (meta?.questionnaireCompletedAt) {
      doc.text(`Questionnaire completed: ${new Date(meta.questionnaireCompletedAt).toLocaleString()}`);
    }
    doc.moveDown(0.5);

    doc.fontSize(8).fillColor('#666').text(
      'Note: Figures in this PDF are simplified. For full interactive charts and the complete web layout, use the online report.',
      { align: 'center' }
    );
    doc.moveDown(0.5);
    doc.fontSize(12).fillColor(COLORS.text);

    // Prominent clinical flags banner (when present)
    const flags = additionalScores?.clinicalFlags;
    if (flags && (flags.suicideRisk || flags.highAce || flags.combinedAnxietyDepression)) {
      doc.rect(50, doc.y, 495, 0).stroke();
      doc.moveDown(0.5);
      doc.fontSize(12).fillColor('#b91c1c').text('⚠ CLINICAL FLAGS — REVIEW REQUIRED', { align: 'center' });
      doc.fontSize(10).fillColor(COLORS.text);
      if (flags.suicideRisk) doc.text(`• ${(flags as { asqPositive?: boolean }).asqPositive ? 'ASQ' : 'PHQ-9 item 9'} positive — immediate suicide risk assessment required`, { align: 'center' });
      if (flags.highAce) doc.text('• High ACE score — trauma-informed care recommended', { align: 'center' });
      if (flags.combinedAnxietyDepression) doc.text('• Combined anxiety and depression — comprehensive assessment recommended', { align: 'center' });
      doc.moveDown(1);
    }

    // Clinical Priority & Executive Summary first
    if (recommendations?.clinicalPriority != null) {
      doc.fontSize(11).fillColor(COLORS.secondary).text(`Clinical Priority: ${recommendations.clinicalPriorityLabel} (${recommendations.clinicalPriority}/100)`);
      doc.moveDown(0.5);
    }
    if (recommendations?.executiveSummary) {
      doc.fontSize(11).fillColor(COLORS.secondary).text('Executive Summary');
      doc.fontSize(10).fillColor(COLORS.text);
      doc.text(recommendations.executiveSummary, { align: 'justify' });
      doc.moveDown(1);
    }
    if (recommendations?.clinicalDiscussionParagraphs?.length) {
      doc.fontSize(11).fillColor(COLORS.secondary).text('Clinical discussion (with references)');
      doc.fontSize(9).fillColor(COLORS.text);
      recommendations.clinicalDiscussionParagraphs.forEach((p) => {
        doc.text(p, { align: 'justify' });
        doc.moveDown(0.35);
      });
      if (recommendations.academicReferenceList?.length) {
        doc.moveDown(0.25);
        doc.fontSize(10).fillColor(COLORS.secondary).text('References');
        doc.fontSize(8).fillColor(COLORS.text);
        recommendations.academicReferenceList.forEach((r, i) => {
          doc.text(`${i + 1}. ${r.citation}`, { align: 'left' });
          doc.moveDown(0.2);
        });
      }
      doc.moveDown(0.5);
    }
    if (recommendations?.reportEducationalNotes?.length) {
      doc.fontSize(11).fillColor(COLORS.secondary).text('How to read this report');
      doc.fontSize(9).fillColor(COLORS.text);
      recommendations.reportEducationalNotes.forEach((line) => doc.text(`• ${line}`, { align: 'justify' }));
      doc.moveDown(0.75);
    }

    // At a glance
    if (scores.sensoryQuadrants || sentimentScores || (additionalScores && (additionalScores.compositeMentalHealth || additionalScores.phq9 || additionalScores.gad7))) {
      doc.fontSize(11).fillColor(COLORS.secondary).text('At a Glance');
      doc.fontSize(10).fillColor(COLORS.text);
      const glance: string[] = [];
      if (scores.sensoryQuadrants) glance.push(`Sensory: ${scores.sensoryQuadrants.dominantQuadrant.replace(/([A-Z])/g, ' $1').trim()}`);
      if (sentimentScores) glance.push(`Mood: ${sentimentScores.moodLabel.charAt(0).toUpperCase() + sentimentScores.moodLabel.slice(1)}`);
      if (additionalScores?.compositeMentalHealth) glance.push(`Mental health index: ${additionalScores.compositeMentalHealth.index}/100`);
      if (additionalScores?.phq9) glance.push(`PHQ-9: ${additionalScores.phq9.total}/27`);
      if (additionalScores?.gad7) glance.push(`GAD-7: ${additionalScores.gad7.total}/21`);
      doc.text(glance.join('  |  '));
      doc.moveDown(1);
    }

    // Radar Chart
    doc.fontSize(14).fillColor(COLORS.primary).text('Radar Chart');
    doc.moveDown(0.5);
    const radarY = doc.y;
    const radarSize = 120;
    const radarCx = 50 + 297 - 80;
    const radarCy = radarY + radarSize + 20;

    // Draw radar grid (polygon outline)
    const catsForRadar = CATEGORY_ORDER.filter((c) => scores.categories[c]);
    const n = catsForRadar.length;

    if (n > 0) {
      doc.strokeColor('#ddd').lineWidth(0.5);
      for (let ring = 1; ring <= 5; ring++) {
        const r = (radarSize / 5) * ring;
        doc.path(
          catsForRadar.map((_, i) => {
            const angle = deg2rad(-90 + (i * 360) / n);
            const x = radarCx + r * Math.cos(angle);
            const y = radarCy + r * Math.sin(angle);
            return i === 0 ? `M ${x} ${y}` : `L ${x} ${y}`;
          }).join(' ')
        ).closePath().stroke();
      }
      // Axis lines
      for (let i = 0; i < n; i++) {
        const angle = deg2rad(-90 + (i * 360) / n);
        const x = radarCx + radarSize * Math.cos(angle);
        const y = radarCy + radarSize * Math.sin(angle);
        doc.moveTo(radarCx, radarCy).lineTo(x, y).stroke();
      }

      // Seeking polygon (filled)
      doc.fillColor(COLORS.seeking).opacity(0.4);
      doc.path(
        catsForRadar.map((cat, i) => {
          const s = scores.categories[cat];
          const r = (s.seekingNormalized / 100) * radarSize;
          const angle = deg2rad(-90 + (i * 360) / n);
          const x = radarCx + r * Math.cos(angle);
          const y = radarCy + r * Math.sin(angle);
          return i === 0 ? `M ${x} ${y}` : `L ${x} ${y}`;
        }).join(' ')
      ).closePath().fill();
      doc.opacity(1);

      // Avoidance polygon (filled)
      doc.fillColor(COLORS.avoidance).opacity(0.3);
      doc.path(
        catsForRadar.map((cat, i) => {
          const s = scores.categories[cat];
          const r = (s.avoidanceNormalized / 100) * radarSize;
          const angle = deg2rad(-90 + (i * 360) / n);
          const x = radarCx + r * Math.cos(angle);
          const y = radarCy + r * Math.sin(angle);
          return i === 0 ? `M ${x} ${y}` : `L ${x} ${y}`;
        }).join(' ')
      ).closePath().fill();
      doc.opacity(1);

      // Legend
      doc.fontSize(8).fillColor(COLORS.text);
      doc.fillColor(COLORS.seeking).rect(radarCx + radarSize - 60, radarCy - radarSize - 25, 8, 8).fill();
      doc.fillColor(COLORS.text).text('Seeking', radarCx + radarSize - 48, radarCy - radarSize - 27);
      doc.fillColor(COLORS.avoidance).rect(radarCx + radarSize - 60, radarCy - radarSize - 14, 8, 8).fill();
      doc.fillColor(COLORS.text).text('Avoidance', radarCx + radarSize - 48, radarCy - radarSize - 16);
    }

    doc.y = radarCy + radarSize + 30;
    doc.moveDown(0.5);

    // Page break before bar chart if we're low on space
    if (doc.y > 450) {
      doc.addPage();
    }

    // Seeking vs Avoidance Bar Chart
    doc.fontSize(14).fillColor(COLORS.primary).text('Seeking vs Avoidance by Category');
    doc.moveDown(0.5);
    const barChartY = doc.y;
    const barWidth = 220;
    const barRowHeight = 22;
    const barLabelWidth = 75;
    const barStartX = 50 + barLabelWidth;

    doc.fontSize(9).fillColor(COLORS.text);
    const catsWithScores = CATEGORY_ORDER.filter((c) => scores.categories[c]);
    for (let i = 0; i < catsWithScores.length; i++) {
      const cat = catsWithScores[i];
      const s = scores.categories[cat];
      const y = barChartY + i * barRowHeight;

      doc.text(CATEGORY_LABELS[cat], 50, y - 2, { width: barLabelWidth - 5 });

      const seekingW = (s.seekingNormalized / 100) * barWidth;
      const avoidanceW = (s.avoidanceNormalized / 100) * barWidth;

      doc.fillColor(COLORS.seeking).rect(barStartX, y - 4, seekingW, 7).fill();
      doc.fillColor(COLORS.avoidance).rect(barStartX, y + 6, avoidanceW, 7).fill();
    }
    doc.y = barChartY + catsWithScores.length * barRowHeight + 28;
    doc.fillColor(COLORS.seeking).rect(barStartX, doc.y - 5, 10, 6).fill();
    doc.fillColor(COLORS.text).text('Seeking (top)', barStartX + 14, doc.y - 7);
    doc.fillColor(COLORS.avoidance).rect(barStartX + 80, doc.y - 5, 10, 6).fill();
    doc.fillColor(COLORS.text).text('Avoidance (bottom)', barStartX + 94, doc.y - 7);
    doc.moveDown(1);

    if (scores.sensoryQuadrants) {
      doc.moveDown(0.5);
      doc.fontSize(14).fillColor(COLORS.primary).text('Sensory Quadrant Model (Dunn 1997)');
      doc.moveDown(0.5);
      doc.fontSize(10).fillColor(COLORS.text);
      const q = scores.sensoryQuadrants as SensoryQuadrantScores;
      doc.text(`Low Registration: ${q.lowRegistration} | Sensation Seeking: ${q.sensationSeeking} | Sensory Sensitivity: ${q.sensorySensitivity} | Sensation Avoiding: ${q.sensationAvoiding}`);
      doc.text(`Dominant: ${q.dominantQuadrant.replace(/([A-Z])/g, ' $1').trim()}`);
      doc.text(`Interpretation: ${q.interpretation}`);
      doc.moveDown(0.5);
    }

    doc.fontSize(14).fillColor(COLORS.primary).text('Summary Overview');
    doc.moveDown(0.5);
    doc.fontSize(10).fillColor(COLORS.text);

    const categories = Object.values(SensoryCategory);
    for (const cat of categories) {
      const s = scores.categories[cat];
      if (!s) continue;
      doc.text(
        `${CATEGORY_LABELS[cat]}: ${s.interpretation} (Seeking: ${s.seekingClassification}, Avoidance: ${s.avoidanceClassification})`
      );
    }
    doc.moveDown(1.5);

    doc.fontSize(14).fillColor(COLORS.primary).text('Category Breakdown');
    doc.moveDown(0.5);

    for (const cat of categories) {
      const s = scores.categories[cat];
      if (!s) continue;
      doc.fontSize(11).fillColor(COLORS.secondary).text(CATEGORY_LABELS[cat]);
      doc.fontSize(10).fillColor(COLORS.text);
      doc.text(`  Seeking: ${s.seekingNormalized}% (${s.seekingClassification})`);
      doc.text(`  Avoidance: ${s.avoidanceNormalized}% (${s.avoidanceClassification})`);
      doc.text(`  Interpretation: ${s.interpretation}`);
      doc.moveDown(0.5);
    }

    if (sentimentScores) {
      doc.moveDown(1);
      doc.fontSize(14).fillColor(COLORS.primary).text('Mood Assessment');
      doc.moveDown(0.5);
      doc.fontSize(10).fillColor(COLORS.text);
      doc.text(`Overall mood: ${sentimentScores.moodLabel.charAt(0).toUpperCase() + sentimentScores.moodLabel.slice(1)}`);
      doc.text(`Interpretation: ${sentimentScores.interpretation}`);
      doc.text(sentimentScores.summary);
      doc.moveDown(0.5);
    }

    if (additionalScores && Object.keys(additionalScores).length > 0) {
      if (additionalScores.compositeMentalHealth) {
        doc.moveDown(1);
        doc.fontSize(14).fillColor(COLORS.primary).text('Composite Mental Health Index');
        doc.moveDown(0.5);
        doc.fontSize(10).fillColor(COLORS.text);
        doc.text(`Index: ${additionalScores.compositeMentalHealth.index}/100 - ${additionalScores.compositeMentalHealth.interpretation}`);
        doc.text(`Based on: ${additionalScores.compositeMentalHealth.components.join(', ')}`);
        doc.moveDown(0.5);
      }
      const flagsSection = additionalScores.clinicalFlags;
      if (flagsSection && (flagsSection.suicideRisk || flagsSection.highAce || flagsSection.combinedAnxietyDepression)) {
        if (doc.y > 550) doc.addPage();
        doc.fontSize(14).fillColor('#b91c1c').text('Clinical Flags (Details)');
        doc.moveDown(0.5);
        doc.fontSize(10).fillColor(COLORS.text);
        if (flagsSection.suicideRisk) doc.text('• PHQ-9 item 9 endorsed — assess suicide risk');
        if (flagsSection.highAce) doc.text('• High ACE score — trauma-informed care may be beneficial');
        if (flagsSection.combinedAnxietyDepression) doc.text('• Combined anxiety and depression — comprehensive assessment recommended');
        doc.moveDown(0.5);
      }
      if (doc.y > 550) doc.addPage();
      if (additionalScores.sensoryMentalHealthCorrelation) {
        doc.fontSize(14).fillColor(COLORS.primary).text('Sensory–Mental Health Correlation');
        doc.moveDown(0.5);
        doc.fontSize(10).fillColor(COLORS.text);
        doc.text(additionalScores.sensoryMentalHealthCorrelation.summary);
        const corrInsights = additionalScores.sensoryMentalHealthCorrelation.insights;
        if (corrInsights?.length) {
          doc.moveDown(0.3);
          corrInsights.forEach((line) => doc.text(`• ${line}`));
        }
        doc.moveDown(0.5);
      }
      doc.moveDown(1);
      doc.fontSize(14).fillColor(COLORS.primary).text('Additional Assessments');
      doc.moveDown(0.5);
      doc.fontSize(10).fillColor(COLORS.text);
      if (additionalScores.phq9) {
        doc.text(`PHQ-9 (Depression): ${additionalScores.phq9.total}/27 - ${additionalScores.phq9.interpretationText}`);
        if (additionalScores.phq9.clinicalFlags?.length) {
          additionalScores.phq9.clinicalFlags.forEach((f) => doc.text(`  • ${f}`));
        }
      }
      if (additionalScores.gad7) doc.text(`GAD-7 (Anxiety): ${additionalScores.gad7.total}/21 - ${additionalScores.gad7.interpretationText}`);
      if (additionalScores.pss4) doc.text(`PSS-4 (Stress): ${additionalScores.pss4.total}/16 - ${additionalScores.pss4.interpretationText}`);
      if (additionalScores.who5) doc.text(`WHO-5 (Well-being): ${additionalScores.who5.index}/100 - ${additionalScores.who5.interpretationText}`);
      if (additionalScores.k10) doc.text(`K10 (Distress): ${additionalScores.k10.total}/50 - ${additionalScores.k10.interpretationText}`);
      if (additionalScores.cdrisc10) doc.text(`CD-RISC-10 (Resilience): ${additionalScores.cdrisc10.total}/40 - ${additionalScores.cdrisc10.interpretationText}`);
      if (additionalScores.rosenberg) doc.text(`Rosenberg (Self-Esteem): ${additionalScores.rosenberg.total}/30 - ${additionalScores.rosenberg.interpretationText}`);
      if (additionalScores.ace) doc.text(`ACE (Trauma): ${additionalScores.ace.total}/10 - ${additionalScores.ace.interpretationText}`);
      if (additionalScores.swls) doc.text(`SWLS (Life satisfaction): ${additionalScores.swls.total}/35 - ${additionalScores.swls.interpretationText}`);
      if (additionalScores.dass21) {
        const d = additionalScores.dass21;
        doc.text(`DASS-21 (doubled subscales): Depression ${d.depression}/42, Anxiety ${d.anxiety}/42, Stress ${d.stress}/42 - ${d.interpretationText}`);
      }
      if (additionalScores.scoff) doc.text(`SCOFF: ${additionalScores.scoff.totalYes}/5 yes - ${additionalScores.scoff.interpretationText}`);
      if (additionalScores.auditc) doc.text(`AUDIT-C: ${additionalScores.auditc.total}/12 - ${additionalScores.auditc.interpretationText}`);
      if (additionalScores.cage) doc.text(`CAGE: ${additionalScores.cage.totalYes}/4 yes - ${additionalScores.cage.interpretationText}`);
      if (additionalScores.stopbang) doc.text(`STOP-BANG: ${additionalScores.stopbang.total}/8 - ${additionalScores.stopbang.interpretationText}`);
      if (additionalScores.cesd20) doc.text(`CES-D: ${additionalScores.cesd20.total}/60 - ${additionalScores.cesd20.interpretationText}`);
      if (additionalScores.tipi) doc.text(`TIPI: ${additionalScores.tipi.interpretationText}`);
      if (additionalScores.pcptsd5) doc.text(`PC-PTSD-5: ${additionalScores.pcptsd5.interpretationText}`);
      if (additionalScores.audit10) doc.text(`AUDIT: ${additionalScores.audit10.total}/40 - ${additionalScores.audit10.interpretationText}`);
      if (additionalScores.minipip20) doc.text(`Mini-IPIP: ${additionalScores.minipip20.interpretationText}`);
      if (additionalScores.phq15) doc.text(`PHQ-15: ${additionalScores.phq15.total}/30 - ${additionalScores.phq15.interpretationText}`);
      if (additionalScores.pss10) doc.text(`PSS-10: ${additionalScores.pss10.total}/40 - ${additionalScores.pss10.interpretationText}`);
      if (additionalScores.spq35) doc.text(`SPQ-35: ${additionalScores.spq35.total}/35 - ${additionalScores.spq35.interpretationText}`);
      if (additionalScores.gsq30) doc.text(`GSQ-30: ${additionalScores.gsq30.total}/120 - ${additionalScores.gsq30.interpretationText}`);
      if (additionalScores.aasp) doc.text(`AASP-style sensory profile: ${additionalScores.aasp.total}/60 - ${additionalScores.aasp.interpretationText}`);
      if (additionalScores.spm2) doc.text(`SPM-2-style functional sensory screen: ${additionalScores.spm2.total}/36 - ${additionalScores.spm2.interpretationText}`);
      if (additionalScores.hsps) doc.text(`HSPS (trait sensitivity): ${additionalScores.hsps.total}/84 - ${additionalScores.hsps.interpretationText}`);
      doc.moveDown(0.5);
    }

    if (recommendations) {
      doc.moveDown(1);
      doc.fontSize(14).fillColor(COLORS.primary).text('Executive Summary & Recommendations');
      doc.moveDown(0.5);
      doc.fontSize(10).fillColor(COLORS.text);
      doc.text(recommendations.executiveSummary, { align: 'justify' });
      doc.moveDown(0.5);
      if (recommendations.reportEducationalNotes?.length) {
        doc.fontSize(11).fillColor(COLORS.secondary).text('How to read this report');
        doc.fontSize(9).fillColor(COLORS.text);
        recommendations.reportEducationalNotes.forEach((line) => doc.text(`• ${line}`, { align: 'justify' }));
        doc.moveDown(0.5);
      }
      if (recommendations.prioritizedRecommendations?.length) {
        doc.fontSize(11).fillColor(COLORS.secondary).text('Prioritized Recommendations');
        doc.fontSize(10).fillColor(COLORS.text);
        recommendations.prioritizedRecommendations.forEach((r) => doc.text(`• ${r}`));
        doc.moveDown(0.5);
      }
      if (recommendations.keyStrengths?.length) {
        doc.fontSize(11).fillColor(COLORS.secondary).text('Key Strengths');
        doc.fontSize(10).fillColor(COLORS.text);
        recommendations.keyStrengths.forEach((s) => doc.text(`• ${s}`));
        doc.moveDown(0.5);
      }
      if (recommendations.concerns?.length) {
        doc.fontSize(11).fillColor('#b91c1c').text('Clinical Concerns');
        doc.fontSize(10).fillColor(COLORS.text);
        recommendations.concerns.forEach((c) => doc.text(`• ${c}`));
        doc.moveDown(0.5);
      }
      if (recommendations.treatmentSuggestions?.length) {
        doc.fontSize(11).fillColor(COLORS.secondary).text('Treatment Suggestions');
        doc.fontSize(10).fillColor(COLORS.text);
        recommendations.treatmentSuggestions.forEach((t) => doc.text(`• ${t}`));
        doc.moveDown(0.5);
      }
      if (recommendations.nextSteps?.length) {
        doc.fontSize(11).fillColor(COLORS.secondary).text('Suggested Next Steps');
        doc.fontSize(10).fillColor(COLORS.text);
        recommendations.nextSteps.forEach((n) => doc.text(`• ${n}`));
        doc.moveDown(0.5);
      }
      if (recommendations.sensoryInterventions?.length) {
        doc.fontSize(11).fillColor(COLORS.secondary).text('Sensory Interventions');
        doc.fontSize(10).fillColor(COLORS.text);
        recommendations.sensoryInterventions.forEach((s) => doc.text(`• ${s}`));
        doc.moveDown(0.5);
      }
      if (recommendations.sensoryDomainAnalysis?.length) {
        doc.fontSize(11).fillColor(COLORS.secondary).text('Sensory domains — detailed commentary');
        doc.fontSize(10).fillColor(COLORS.text);
        recommendations.sensoryDomainAnalysis.forEach((s) => doc.text(`• ${s}`, { align: 'justify' }));
        doc.moveDown(0.5);
      }
      if (recommendations.mentalHealthNarrative?.length) {
        doc.fontSize(11).fillColor(COLORS.secondary).text('Mental health measures — score narratives');
        doc.fontSize(10).fillColor(COLORS.text);
        recommendations.mentalHealthNarrative.forEach((s) => doc.text(`• ${s}`, { align: 'justify' }));
        doc.moveDown(0.5);
      }
      if (recommendations.clinicalSynthesis?.length) {
        doc.fontSize(11).fillColor(COLORS.secondary).text('How findings fit together');
        doc.fontSize(10).fillColor(COLORS.text);
        recommendations.clinicalSynthesis.forEach((s) => doc.text(`• ${s}`, { align: 'justify' }));
        doc.moveDown(0.5);
      }
      if (recommendations.functionalImplications?.length) {
        doc.fontSize(11).fillColor(COLORS.secondary).text('School, work, and daily life');
        doc.fontSize(10).fillColor(COLORS.text);
        recommendations.functionalImplications.forEach((s) => doc.text(`• ${s}`, { align: 'justify' }));
        doc.moveDown(0.5);
      }
      if (recommendations.monitoringAndFollowUp?.length) {
        doc.fontSize(11).fillColor(COLORS.secondary).text('Monitoring and follow-up');
        doc.fontSize(10).fillColor(COLORS.text);
        recommendations.monitoringAndFollowUp.forEach((s) => doc.text(`• ${s}`, { align: 'justify' }));
        doc.moveDown(0.5);
      }
    }

    const ins = meta?.integrationInsights;
    if (
      ins &&
      (ins.awellCrossCheck ||
        (ins.harmony?.summaryLines && ins.harmony.summaryLines.length > 0) ||
        ins.harmony?.error ||
        (ins.llm?.patientEducation && ins.llm.patientEducation.length > 0) ||
        (ins.llm?.howMeasuresConnect && ins.llm.howMeasuresConnect.length > 0) ||
        (ins.llm?.followUpDiscussionPrompts && ins.llm.followUpDiscussionPrompts.length > 0) ||
        (ins.llm?.literatureInformedParagraphs && ins.llm.literatureInformedParagraphs.length > 0) ||
        ins.llm?.error ||
        ins.vendorRelay)
    ) {
      doc.moveDown(0.75);
      doc.fontSize(12).fillColor(COLORS.primary).text('Integration enrichment');
      doc.fontSize(8).fillColor('#666').text(`Snapshot: ${ins.generatedAt}`);
      doc.moveDown(0.4);
      doc.fontSize(10).fillColor(COLORS.text);
      if (ins.awellCrossCheck?.phq9) {
        const x = ins.awellCrossCheck.phq9;
        doc.text(
          `Awell PHQ-9 cross-check: stored total ${x.ours}, library total ${x.awell ?? 'n/a'}, match ${x.match === true ? 'yes' : x.match === false ? 'no' : 'n/a'}.`
        );
        if (x.note) doc.text(x.note);
        doc.moveDown(0.3);
      }
      if (ins.awellCrossCheck?.gad7) {
        const x = ins.awellCrossCheck.gad7;
        doc.text(
          `Awell GAD-7 cross-check: stored total ${x.ours}, library total ${x.awell ?? 'n/a'}, match ${x.match === true ? 'yes' : x.match === false ? 'no' : 'n/a'}.`
        );
        if (x.note) doc.text(x.note);
        doc.moveDown(0.3);
      }
      if (ins.harmony) {
        doc.fontSize(11).fillColor(COLORS.secondary).text('Harmony (instrument similarity)');
        doc.fontSize(10).fillColor(COLORS.text);
        ins.harmony.summaryLines.forEach((l) => doc.text(`• ${l}`, { align: 'justify' }));
        if (ins.harmony.error) doc.fillColor('#b91c1c').text(`Error: ${ins.harmony.error}`);
        doc.fillColor(COLORS.text);
        doc.moveDown(0.3);
      }
      if (ins.llm) {
        doc.fontSize(11).fillColor(COLORS.secondary).text('LLM educational add-on (not clinical advice)');
        doc.fontSize(10).fillColor(COLORS.text);
        if (ins.llm.patientEducation.length > 0) {
          doc.fontSize(10).fillColor(COLORS.secondary).text('Patient / family');
          ins.llm.patientEducation.forEach((l) => doc.text(`• ${l}`, { align: 'justify' }));
          doc.moveDown(0.2);
        }
        if (ins.llm.howMeasuresConnect && ins.llm.howMeasuresConnect.length > 0) {
          doc.fontSize(10).fillColor(COLORS.secondary).text('Clinician: how measures may relate');
          ins.llm.howMeasuresConnect.forEach((l) => doc.text(`• ${l}`, { align: 'justify' }));
          doc.moveDown(0.2);
        }
        if (ins.llm.followUpDiscussionPrompts && ins.llm.followUpDiscussionPrompts.length > 0) {
          doc.fontSize(10).fillColor(COLORS.secondary).text('Discussion prompts');
          ins.llm.followUpDiscussionPrompts.forEach((l) => doc.text(`• ${l}`, { align: 'justify' }));
          doc.moveDown(0.2);
        }
        if (ins.llm.literatureInformedParagraphs && ins.llm.literatureInformedParagraphs.length > 0) {
          doc.fontSize(10).fillColor(COLORS.secondary).text('Additional literature-informed discussion (model-generated)');
          doc.fontSize(9).fillColor(COLORS.text);
          ins.llm.literatureInformedParagraphs.forEach((p) => {
            doc.text(p, { align: 'justify' });
            doc.moveDown(0.3);
          });
        }
        if (ins.llm.disclaimer) doc.fontSize(9).fillColor('#666').text(ins.llm.disclaimer, { align: 'justify' });
        if (ins.llm.error) doc.fillColor('#b91c1c').text(`Error: ${ins.llm.error}`);
        doc.fillColor(COLORS.text);
        doc.moveDown(0.3);
      }
      if (ins.vendorRelay) {
        doc.fontSize(11).fillColor(COLORS.secondary).text('Vendor webhook relay');
        doc.fontSize(10).fillColor(COLORS.text).text(
          `Targets: ${ins.vendorRelay.targets.join(', ')}. All HTTP OK: ${ins.vendorRelay.allAccepted ? 'yes' : 'no'}.`
        );
        if (ins.vendorRelay.errors?.length) {
          ins.vendorRelay.errors.forEach((e) => doc.fillColor('#b91c1c').text(e));
          doc.fillColor(COLORS.text);
        }
        doc.moveDown(0.3);
      }
    }

    if (therapistNotes) {
      doc.moveDown(1);
      doc.fontSize(14).fillColor(COLORS.primary).text('Therapist Insights');
      doc.moveDown(0.5);
      doc.fontSize(10).fillColor(COLORS.text).text(therapistNotes);
    }

    doc.moveDown(1.5);
    doc.fontSize(8).fillColor('#666');
    const battery = formatAssessmentBattery(meta?.assessmentsIncluded);
    if (battery) {
      doc.text(`Assessment battery: ${battery}`, { align: 'left' });
      doc.moveDown(0.3);
    }
    doc.text(
      'Cutoffs and interpretations follow published instrument guidance. This report is not a diagnosis and does not replace clinical judgment.',
      { align: 'left' }
    );
    doc.moveDown(0.5);
    doc.fontSize(9).fillColor('#999').text(
      'Generated by Soulful Sensory Lab - Sensory Profiling Platform',
      { align: 'center' }
    );

    doc.end();
  });
}

/** Generates a one-page personalized sensory toolkit PDF. */
export function generateToolkitPDF(
  patientName: string,
  recommendations: ReportRecommendations
): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({ margin: 50, size: 'A4' });
    const chunks: Buffer[] = [];
    doc.on('data', (chunk) => chunks.push(chunk));
    doc.on('end', () => resolve(Buffer.concat(chunks)));
    doc.on('error', reject);

    doc.fontSize(22).fillColor(COLORS.primary).text('Your Personalized Sensory Toolkit', { align: 'center' });
    doc.moveDown(0.5);
    doc.fontSize(12).fillColor(COLORS.text).text(`Prepared for: ${patientName}`, { align: 'center' });
    doc.moveDown(2);

    // Daily strategies (sensory interventions)
    const sensoryItems = recommendations.sensoryInterventions || [];
    if (sensoryItems.length > 0) {
      doc.fontSize(14).fillColor(COLORS.secondary).text('Daily Sensory Strategies');
      doc.moveDown(0.5);
      doc.fontSize(10).fillColor(COLORS.text);
      sensoryItems.forEach((item, i) => {
        doc.text(`${i + 1}. ${item}`);
        doc.moveDown(0.3);
      });
      doc.moveDown(1);
    }

    // When overwhelmed (prioritized / urgent)
    const priorityItems = recommendations.prioritizedRecommendations || [];
    if (priorityItems.length > 0) {
      doc.fontSize(14).fillColor(COLORS.secondary).text('When Overwhelmed — Start Here');
      doc.moveDown(0.5);
      doc.fontSize(10).fillColor(COLORS.text);
      priorityItems.slice(0, 5).forEach((item, i) => {
        doc.text(`${i + 1}. ${item}`);
        doc.moveDown(0.3);
      });
      doc.moveDown(1);
    }

    // Next steps (follow-up)
    const nextItems = recommendations.nextSteps || [];
    if (nextItems.length > 0) {
      doc.fontSize(14).fillColor(COLORS.secondary).text('Suggested Next Steps');
      doc.moveDown(0.5);
      doc.fontSize(10).fillColor(COLORS.text);
      nextItems.slice(0, 3).forEach((item, i) => {
        doc.text(`${i + 1}. ${item}`);
        doc.moveDown(0.3);
      });
    }

    doc.moveDown(2);
    doc.fontSize(9).fillColor('#999').text(
      'Soulful Sensory Lab - Use this as a reference for daily sensory strategies.',
      { align: 'center' }
    );

    doc.end();
  });
}

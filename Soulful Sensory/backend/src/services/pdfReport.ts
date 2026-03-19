import PDFDocument from 'pdfkit';
import { SensoryCategory } from '@prisma/client';
import { ScoringResult } from './scoring';

const CATEGORY_LABELS: Record<SensoryCategory, string> = {
  VISUAL: 'Visual',
  AUDITORY: 'Auditory',
  TACTILE: 'Tactile',
  PROPRIOCEPTIVE: 'Proprioceptive',
  VESTIBULAR: 'Vestibular',
  OLFACTORY: 'Olfactory',
  GUSTATORY: 'Gustatory',
};

const COLORS = {
  primary: '#14b8a6',
  secondary: '#2dd4bf',
  seeking: '#14b8a6',
  avoidance: '#2dd4bf',
  text: '#333',
  light: '#f8faf9',
};

const CATEGORY_ORDER: SensoryCategory[] = [
  'VISUAL', 'AUDITORY', 'TACTILE', 'PROPRIOCEPTIVE', 'VESTIBULAR', 'OLFACTORY', 'GUSTATORY',
];

function deg2rad(deg: number): number {
  return (deg * Math.PI) / 180;
}

export function generatePDF(
  patientName: string,
  testDate: string,
  scores: ScoringResult,
  therapistNotes?: string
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
    doc.moveDown(1.5);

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

    if (therapistNotes) {
      doc.moveDown(1);
      doc.fontSize(14).fillColor(COLORS.primary).text('Therapist Insights');
      doc.moveDown(0.5);
      doc.fontSize(10).fillColor(COLORS.text).text(therapistNotes);
    }

    doc.moveDown(2);
    doc.fontSize(9).fillColor('#999').text(
      'Generated by Soulful Sensory Lab - Sensory Profiling Platform',
      { align: 'center' }
    );

    doc.end();
  });
}

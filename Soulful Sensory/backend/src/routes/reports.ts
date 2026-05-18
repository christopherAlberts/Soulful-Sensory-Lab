import { Router } from 'express';
import { PrismaClient } from '@prisma/client';
import { authenticate, requireRole } from '../middleware/auth';
import { Role } from '@prisma/client';
import { generatePDF, generateToolkitPDF } from '../services/pdfReport';
import { generateReportRecommendations } from '../services/reportRecommendations';
import { reportToFhirBundle } from '../services/fhirExport';
import { buildSampleReportData, buildSampleStandardizedResponses } from '../services/sampleReportData';
import { gatherReportIntegrationInsights } from '../services/integrations/gatherReportIntegrations';
import { ASSESSMENT_IDS, parseAssessmentsJson } from '../config/assessments';
import { batteryFingerprint, QUESTIONNAIRE_SCHEMA_VERSION } from '../config/reportAudit';
import { buildReportResponseEvidence, buildSampleResponseEvidence } from '../services/reportEvidence';
import { normalizeClinicalStyle } from '../config/clinicalStyle';

const router = Router();
const prisma = new PrismaClient();

const REPORT_VISIBLE_GRAPH_IDS = [
  'quadrantHeatmap',
  'radarProfile',
  'seekingAvoidanceBars',
  'stackedCategoryDistribution',
  'mentalHealthComparison',
  'interpretationDistribution',
  'sensoryMentalHealthScatter',
  'severityMatrixBubble',
  'triggerPareto',
  'profileCards',
  'iconSummaryStrip',
  'bodyMap',
  'timeSensoryHeatmap',
  'prePostIntervention',
  'sensoryTrendLines',
] as const;

async function getClinicalStyleSetting() {
  const row = await prisma.systemSettings.findUnique({ where: { key: 'clinical_style' } });
  return normalizeClinicalStyle(row?.value);
}

async function getReportVisibleGraphsSetting() {
  const row = await prisma.systemSettings.findUnique({ where: { key: 'report_visible_graphs' } });
  if (!row?.value) return [...REPORT_VISIBLE_GRAPH_IDS];
  try {
    const parsed = JSON.parse(row.value) as unknown;
    if (!Array.isArray(parsed)) return [...REPORT_VISIBLE_GRAPH_IDS];
    const valid = parsed.filter(
      (id): id is (typeof REPORT_VISIBLE_GRAPH_IDS)[number] =>
        typeof id === 'string' && REPORT_VISIBLE_GRAPH_IDS.includes(id as (typeof REPORT_VISIBLE_GRAPH_IDS)[number])
    );
    return valid.length > 0 ? valid : [...REPORT_VISIBLE_GRAPH_IDS];
  } catch {
    return [...REPORT_VISIBLE_GRAPH_IDS];
  }
}

function parseStandardizedResponsesJson(raw: string | null): Record<string, Record<string, number>> | null {
  if (!raw) return null;
  try {
    const o = JSON.parse(raw) as Record<string, unknown>;
    if (!o || typeof o !== 'object') return null;
    const out: Record<string, Record<string, number>> = {};
    for (const [k, v] of Object.entries(o)) {
      if (v && typeof v === 'object' && !Array.isArray(v)) {
        const inner: Record<string, number> = {};
        for (const [ik, iv] of Object.entries(v as Record<string, unknown>)) {
          if (typeof iv === 'number') inner[ik] = iv;
        }
        if (Object.keys(inner).length) out[k] = inner;
      }
    }
    return Object.keys(out).length ? out : null;
  } catch {
    return null;
  }
}

function parseStringOptions(raw: string | null): string[] {
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw) as unknown;
    if (Array.isArray(parsed)) {
      return parsed
        .map((v) => (typeof v === 'string' ? v.trim() : ''))
        .filter((v) => v.length > 0);
    }
    if (parsed && typeof parsed === 'object' && Array.isArray((parsed as { options?: unknown }).options)) {
      return (parsed as { options: unknown[] }).options
        .map((v) => (typeof v === 'string' ? v.trim() : ''))
        .filter((v) => v.length > 0);
    }
  } catch {
    return [];
  }
  return [];
}

function parseImageChoiceOptions(raw: string | null): { label: string; meaning?: string }[] {
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return [];
    return parsed
      .map((row) => (row && typeof row === 'object' ? row as Record<string, unknown> : null))
      .filter((row): row is Record<string, unknown> => !!row && typeof row.label === 'string')
      .map((row) => ({
        label: String(row.label).trim(),
        meaning: typeof row.meaning === 'string' ? row.meaning.trim() : undefined,
      }))
      .filter((row) => row.label.length > 0);
  } catch {
    return [];
  }
}

function parseSliderConfig(raw: string | null): { min: number; max: number; minLabel?: string; maxLabel?: string } {
  if (!raw) return { min: 0, max: 10 };
  try {
    const parsed = JSON.parse(raw) as unknown;
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return { min: 0, max: 10 };
    const rec = parsed as Record<string, unknown>;
    const minRaw = typeof rec.min === 'number' ? rec.min : Number(rec.min);
    const maxRaw = typeof rec.max === 'number' ? rec.max : Number(rec.max);
    const min = Number.isFinite(minRaw) ? Math.round(minRaw) : 0;
    const max = Number.isFinite(maxRaw) ? Math.round(maxRaw) : 10;
    return {
      min,
      max: max > min ? max : min + 1,
      minLabel: typeof rec.minLabel === 'string' ? rec.minLabel.trim() : '',
      maxLabel: typeof rec.maxLabel === 'string' ? rec.maxLabel.trim() : '',
    };
  } catch {
    return { min: 0, max: 10 };
  }
}

function describeQuestionResponse(row: {
  response: number;
  followUpText: string | null;
  question: { scaleType: string; scaleLabels: string | null; allowNotApplicable: boolean };
}): string | null {
  const scaleType = row.question.scaleType || 'Likert';
  if (scaleType === 'FreeText') return row.followUpText?.trim() || null;
  if (scaleType === 'ImageChoice') {
    const options = parseImageChoiceOptions(row.question.scaleLabels);
    const selected = options[row.response - 1];
    if (!selected) return `Selected option #${row.response}`;
    return selected.meaning
      ? `Selected "${selected.label}" - ${selected.meaning}`
      : `Selected "${selected.label}"`;
  }
  if (scaleType === 'YesNo') return row.response >= 3 ? 'Yes' : 'No';
  if (scaleType === 'SingleChoice') {
    const options = parseStringOptions(row.question.scaleLabels);
    return options[row.response - 1] ? `Selected "${options[row.response - 1]}"` : `Selected option #${row.response}`;
  }
  if (scaleType === 'MultiSelect') {
    if (!row.followUpText) return null;
    try {
      const parsed = JSON.parse(row.followUpText) as unknown;
      const selected = parsed && typeof parsed === 'object' && Array.isArray((parsed as { selected?: unknown }).selected)
        ? (parsed as { selected: unknown[] }).selected.map((v) => Number(v)).filter((v) => Number.isInteger(v) && v > 0)
        : [];
      if (selected.length === 0) return null;
      const options = parseStringOptions(row.question.scaleLabels);
      const labels = selected.map((i) => options[i - 1] || `Option #${i}`);
      return `Selected: ${labels.join(', ')}`;
    } catch {
      return row.followUpText;
    }
  }
  if (scaleType === 'Ranking') {
    if (!row.followUpText) return null;
    try {
      const parsed = JSON.parse(row.followUpText) as unknown;
      const ranking = parsed && typeof parsed === 'object' && Array.isArray((parsed as { ranking?: unknown }).ranking)
        ? (parsed as { ranking: unknown[] }).ranking.map((v) => Number(v)).filter((v) => Number.isInteger(v) && v > 0)
        : [];
      if (ranking.length === 0) return null;
      const options = parseStringOptions(row.question.scaleLabels);
      const labels = ranking.map((i, idx) => `${idx + 1}. ${options[i - 1] || `Option #${i}`}`);
      return `Ranking: ${labels.join(' | ')}`;
    } catch {
      return row.followUpText;
    }
  }
  if (scaleType === 'NumericSlider') {
    const slider = parseSliderConfig(row.question.scaleLabels);
    const left = slider.minLabel ? ` (${slider.minLabel})` : '';
    const right = slider.maxLabel ? ` (${slider.maxLabel})` : '';
    return `Value: ${row.response} (range ${slider.min}${left} to ${slider.max}${right})`;
  }
  if (row.response === 6 && row.question.allowNotApplicable) return 'Not applicable';
  return row.followUpText?.trim() || null;
}

// Preview JSON - must be before /:id routes
router.get('/preview', authenticate, requireRole(Role.ADMIN), async (req, res) => {
  const assessmentsParam = req.query.assessments as string | undefined;
  const assessments = assessmentsParam
    ? assessmentsParam.split(',').map((s) => s.trim()).filter((id) => ASSESSMENT_IDS.includes(id as any))
    : ['sensory', 'sentiment'];

  const list = assessments.length > 0 ? assessments : ['sensory', 'sentiment'];
  const { scores, sentimentScores, additionalScores } = buildSampleReportData(list);
  const clinicalStyle = await getClinicalStyleSetting();
  const reportVisibleGraphs = await getReportVisibleGraphsSetting();
  const recommendations = generateReportRecommendations(scores, sentimentScores, additionalScores, clinicalStyle);
  const responseEvidence = buildSampleResponseEvidence(list);
  const sampleStd = buildSampleStandardizedResponses(list);
  const integrationInsights = await gatherReportIntegrationInsights({
    scores,
    sentimentScores,
    additionalScores,
    recommendations,
    standardizedResponses: sampleStd,
    assessmentsIncluded: list,
  });

  res.setHeader('Cache-Control', 'private, no-store');
  res.json({
    patientName: 'Sample Patient (Preview)',
    createdAt: new Date().toISOString(),
    scores,
    sentimentScores,
    additionalScores,
    recommendations,
    therapistNotes: [],
    followUpResponses: [],
    assessmentsIncluded: list,
    questionnaireCompletedAt: null,
    responseEvidence,
    integrationInsights,
    reportVisibleGraphs,
    auditMeta: {
      questionnaireSchemaVersion: QUESTIONNAIRE_SCHEMA_VERSION,
      apiVersion: process.env.npm_package_version || '1.0.0',
      batteryFingerprint: batteryFingerprint(list),
      questionnaireResponseId: 'preview',
    },
  });
});

// Preview PDF - must be before /:id routes
router.get('/preview/pdf', authenticate, requireRole(Role.ADMIN), async (req, res) => {
  const assessmentsParam = req.query.assessments as string | undefined;
  const assessments = assessmentsParam
    ? assessmentsParam.split(',').map((s) => s.trim()).filter((id) => ASSESSMENT_IDS.includes(id as any))
    : ['sensory', 'sentiment'];

  const list = assessments.length > 0 ? assessments : ['sensory', 'sentiment'];
  const { scores, sentimentScores, additionalScores } = buildSampleReportData(list);
  const clinicalStyle = await getClinicalStyleSetting();
  const reportVisibleGraphs = await getReportVisibleGraphsSetting();
  const recommendations = generateReportRecommendations(scores, sentimentScores, additionalScores, clinicalStyle);
  const sampleStd = buildSampleStandardizedResponses(list);
  const integrationInsights = await gatherReportIntegrationInsights({
    scores,
    sentimentScores,
    additionalScores,
    recommendations,
    standardizedResponses: sampleStd,
    assessmentsIncluded: list,
  });

  const pdf = await generatePDF(
    'Sample Patient (Preview)',
    new Date().toLocaleDateString(),
    scores,
    undefined,
    sentimentScores,
    additionalScores,
    recommendations,
    {
      assessmentsIncluded: list,
      questionnaireCompletedAt: null,
      integrationInsights,
    }
  );

  res.setHeader('Cache-Control', 'private, no-store');
  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader('Content-Disposition', 'inline; filename="soulful-sensory-report-preview.pdf"');
  res.send(pdf);
});

// History - must be before /:id routes
router.get('/history', authenticate, async (req, res) => {
  const patientProfileId = req.query.patientProfileId as string | undefined;
  const user = await prisma.user.findUnique({
    where: { id: req.user!.userId },
    include: { patientProfile: true },
  });

  let targetProfileId: string | null = null;
  if (patientProfileId) {
    const tp = await prisma.therapistProfile.findUnique({ where: { userId: req.user!.userId } });
    const patient = await prisma.patientProfile.findFirst({
      where: { id: patientProfileId, therapistId: tp?.id ?? undefined },
    });
    if (patient) targetProfileId = patient.id;
  } else if (user?.patientProfile) {
    targetProfileId = user.patientProfile.id;
  }

  if (!targetProfileId) {
    return res.status(403).json({ error: 'Access denied or patient not found' });
  }

  const reports = await prisma.report.findMany({
    where: { patientProfileId: targetProfileId },
    orderBy: { createdAt: 'asc' },
    select: { id: true, createdAt: true, scoresJson: true, sentimentScoresJson: true, additionalScoresJson: true },
  });

  const clinicalStyle = await getClinicalStyleSetting();
  const history = reports.map((r) => {
    let dominantQuadrant = '';
    let compositeIndex: number | null = null;
    let clinicalPriority: number | null = null;
    let phq9Total: number | null = null;
    let gad7Total: number | null = null;
    let who5Index: number | null = null;
    try {
      const scores = JSON.parse(r.scoresJson);
      dominantQuadrant = scores.sensoryQuadrants?.dominantQuadrant || '';
      const add = r.additionalScoresJson ? JSON.parse(r.additionalScoresJson) : {};
      compositeIndex = add.compositeMentalHealth?.index ?? null;
      phq9Total = typeof add.phq9?.total === 'number' ? add.phq9.total : null;
      gad7Total = typeof add.gad7?.total === 'number' ? add.gad7.total : null;
      who5Index = typeof add.who5?.index === 'number' ? add.who5.index : null;
      const recs = generateReportRecommendations(scores, r.sentimentScoresJson ? JSON.parse(r.sentimentScoresJson) : null, add, clinicalStyle);
      clinicalPriority = recs.clinicalPriority ?? null;
    } catch {
      // ignore parse errors
    }
    return {
      id: r.id,
      createdAt: r.createdAt,
      dominantQuadrant,
      compositeMentalHealthIndex: compositeIndex,
      clinicalPriority,
      phq9Total,
      gad7Total,
      who5Index,
    };
  });

  res.json(history);
});

// Compare - must be before /:id routes
router.get('/compare', authenticate, async (req, res) => {
  const idsParam = req.query.ids as string | undefined;
  const ids = idsParam ? idsParam.split(',').map((s) => s.trim()).filter(Boolean) : [];
  if (ids.length !== 2) {
    return res.status(400).json({ error: 'Exactly two report IDs required (ids=id1,id2)' });
  }

  const reports = await prisma.report.findMany({
    where: { id: { in: ids } },
    include: { patientProfile: { include: { user: true } } },
  });

  if (reports.length !== 2) {
    return res.status(404).json({ error: 'One or both reports not found' });
  }

  const samePatient = reports[0].patientProfileId === reports[1].patientProfileId;
  if (!samePatient) {
    return res.status(400).json({ error: 'Reports must be from the same patient' });
  }

  const isPatient = reports[0].patientProfile.userId === req.user!.userId;
  const isTherapist = reports[0].patientProfile.therapistId &&
    (await prisma.therapistProfile.findUnique({ where: { id: reports[0].patientProfile.therapistId } }))?.userId === req.user!.userId;
  const isAdmin = req.user!.role === Role.ADMIN;

  if (!isPatient && !isTherapist && !isAdmin) {
    return res.status(403).json({ error: 'Access denied' });
  }

  const [r1, r2] = reports.sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime());
  const s1 = JSON.parse(r1.scoresJson);
  const s2 = JSON.parse(r2.scoresJson);
  const add1 = r1.additionalScoresJson ? JSON.parse(r1.additionalScoresJson) : {};
  const add2 = r2.additionalScoresJson ? JSON.parse(r2.additionalScoresJson) : {};

  const comparison: Record<string, { baseline: number | string; current: number | string; change: string }> = {};
  const cats = s1.categories || {};
  for (const [cat, v1] of Object.entries(cats)) {
    const v2 = (s2.categories || {})[cat];
    if (!v2) continue;
    const s1Avg = ((v1 as any).seekingNormalized + (v1 as any).avoidanceNormalized) / 2;
    const s2Avg = ((v2 as any).seekingNormalized + (v2 as any).avoidanceNormalized) / 2;
    const diff = s2Avg - s1Avg;
    comparison[`sensory_${cat}`] = {
      baseline: Math.round(s1Avg),
      current: Math.round(s2Avg),
      change: diff > 0 ? 'increased' : diff < 0 ? 'decreased' : 'unchanged',
    };
  }

  const q1 = s1.sensoryQuadrants;
  const q2 = s2.sensoryQuadrants;
  if (q1 && q2) {
    comparison.dominantQuadrant = {
      baseline: q1.dominantQuadrant,
      current: q2.dominantQuadrant,
      change: q1.dominantQuadrant === q2.dominantQuadrant ? 'unchanged' : 'changed',
    };
  }

  const c1 = add1.compositeMentalHealth?.index;
  const c2 = add2.compositeMentalHealth?.index;
  if (c1 != null && c2 != null) {
    const diff = c2 - c1;
    comparison.compositeMentalHealth = {
      baseline: c1,
      current: c2,
      change: diff > 0 ? 'improved' : diff < 0 ? 'declined' : 'unchanged',
    };
  }

  res.json({
    baseline: { id: r1.id, createdAt: r1.createdAt },
    current: { id: r2.id, createdAt: r2.createdAt },
    patientName: `${r1.patientProfile.user.firstName} ${r1.patientProfile.user.lastName}`,
    comparison,
  });
});

router.get('/', authenticate, async (req, res) => {
  const user = await prisma.user.findUnique({
    where: { id: req.user!.userId },
    include: { patientProfile: true },
  });

  if (!user?.patientProfile) {
    return res.json([]);
  }

  const reports = await prisma.report.findMany({
    where: { patientProfileId: user.patientProfile.id },
    orderBy: { createdAt: 'desc' },
    include: {
      therapistNotes: true,
    },
  });

  res.json(
    reports.map((r) => ({
      id: r.id,
      createdAt: r.createdAt,
      scoresJson: r.scoresJson,
      therapistNotes: r.therapistNotes,
    }))
  );
});

router.get('/:id', authenticate, async (req, res) => {
  const report = await prisma.report.findFirst({
    where: { id: req.params.id },
    include: {
      patientProfile: { include: { user: true } },
      therapistNotes: true,
    },
  });

  if (!report) {
    return res.status(404).json({ error: 'Report not found' });
  }

  const isPatient = report.patientProfile.userId === req.user!.userId;
  const isTherapist = report.patientProfile.therapistId && 
    (await prisma.therapistProfile.findUnique({
      where: { id: report.patientProfile.therapistId },
    }))?.userId === req.user!.userId;
  const isAdmin = req.user!.role === Role.ADMIN;

  if (!isPatient && !isTherapist && !isAdmin) {
    return res.status(403).json({ error: 'Access denied' });
  }

  const scores = JSON.parse(report.scoresJson);

  const questionnaireResponse = await prisma.questionnaireResponse.findFirst({
    where: { id: report.questionnaireResponseId },
    include: {
      questionResponses: { include: { question: true } },
    },
  });

  const followUpResponses = questionnaireResponse?.questionResponses
    .map((r) => {
      const followUpText = describeQuestionResponse(r);
      if (!followUpText) return null;
      return {
        questionText: r.question.questionText,
        followUpText,
      };
    })
    .filter((r): r is { questionText: string; followUpText: string } => r !== null) ?? [];

  const sentimentScores = report.sentimentScoresJson
    ? JSON.parse(report.sentimentScoresJson)
    : null;

  const additionalScores = report.additionalScoresJson
    ? JSON.parse(report.additionalScoresJson)
    : null;

  const clinicalStyle = await getClinicalStyleSetting();
  const reportVisibleGraphs = await getReportVisibleGraphsSetting();
  const recommendations = generateReportRecommendations(
    scores,
    sentimentScores,
    additionalScores,
    clinicalStyle
  );

  const assessmentsIncluded = questionnaireResponse
    ? parseAssessmentsJson(questionnaireResponse.assessmentsJson)
    : [];

  const standardizedResponses = questionnaireResponse
    ? parseStandardizedResponsesJson(questionnaireResponse.standardizedResponsesJson)
    : null;

  const integrationInsights = await gatherReportIntegrationInsights({
    scores,
    sentimentScores,
    additionalScores,
    recommendations,
    standardizedResponses,
    assessmentsIncluded,
  });

  const responseEvidence = questionnaireResponse
    ? await buildReportResponseEvidence(prisma, {
        questionResponses: questionnaireResponse.questionResponses,
        sentimentResponsesJson: questionnaireResponse.sentimentResponsesJson,
        standardizedResponsesJson: questionnaireResponse.standardizedResponsesJson,
      })
    : buildSampleResponseEvidence([]);

  const auditMeta = {
    questionnaireSchemaVersion: QUESTIONNAIRE_SCHEMA_VERSION,
    apiVersion: process.env.npm_package_version || '1.0.0',
    batteryFingerprint: batteryFingerprint(assessmentsIncluded),
    questionnaireResponseId: report.questionnaireResponseId,
  };

  res.json({
    id: report.id,
    createdAt: report.createdAt,
    patientProfileId: report.patientProfileId,
    patientName: `${report.patientProfile.user.firstName} ${report.patientProfile.user.lastName}`,
    questionnaireResponseId: report.questionnaireResponseId,
    scores,
    sentimentScores,
    additionalScores,
    recommendations,
    therapistNotes: report.therapistNotes,
    followUpResponses,
    assessmentsIncluded,
    questionnaireCompletedAt: questionnaireResponse?.completedAt?.toISOString() ?? null,
    responseEvidence,
    integrationInsights,
    reportVisibleGraphs,
    auditMeta,
  });
});

router.get('/:id/pdf', authenticate, async (req, res) => {
  const report = await prisma.report.findFirst({
    where: { id: req.params.id },
    include: {
      patientProfile: { include: { user: true } },
      therapistNotes: true,
      questionnaireResponse: true,
    },
  });

  if (!report) {
    return res.status(404).json({ error: 'Report not found' });
  }

  const isPatient = report.patientProfile.userId === req.user!.userId;
  const isTherapist = report.patientProfile.therapistId &&
    (await prisma.therapistProfile.findUnique({
      where: { id: report.patientProfile.therapistId },
    }))?.userId === req.user!.userId;
  const isAdmin = req.user!.role === Role.ADMIN;

  if (!isPatient && !isTherapist && !isAdmin) {
    return res.status(403).json({ error: 'Access denied' });
  }

  const scores = JSON.parse(report.scoresJson) as import('../services/scoring').ScoringResult;
  const patientName = `${report.patientProfile.user.firstName} ${report.patientProfile.user.lastName}`;
  const therapistNotes = report.therapistNotes
    .map((n) => n.content)
    .join('\n\n');
  const sentimentScores = report.sentimentScoresJson
    ? (JSON.parse(report.sentimentScoresJson) as import('../services/pdfReport').SentimentResult)
    : null;

  const additionalScores = report.additionalScoresJson
    ? (JSON.parse(report.additionalScoresJson) as import('../services/pdfReport').AdditionalScores)
    : null;

  const clinicalStyle = await getClinicalStyleSetting();
  const recommendations = generateReportRecommendations(
    scores,
    sentimentScores,
    additionalScores,
    clinicalStyle
  );

  const assessmentsIncludedPdf = parseAssessmentsJson(report.questionnaireResponse?.assessmentsJson);
  const standardizedResponsesPdf = report.questionnaireResponse?.standardizedResponsesJson
    ? parseStandardizedResponsesJson(report.questionnaireResponse.standardizedResponsesJson)
    : null;

  const integrationInsights = await gatherReportIntegrationInsights({
    scores,
    sentimentScores,
    additionalScores,
    recommendations,
    standardizedResponses: standardizedResponsesPdf,
    assessmentsIncluded: assessmentsIncludedPdf,
  });

  const pdfMeta = {
    assessmentsIncluded: assessmentsIncludedPdf,
    questionnaireCompletedAt: report.questionnaireResponse?.completedAt?.toISOString() ?? null,
    integrationInsights,
  };

  const pdf = await generatePDF(
    patientName,
    new Date(report.createdAt).toLocaleDateString(),
    scores,
    therapistNotes || undefined,
    sentimentScores,
    additionalScores,
    recommendations,
    pdfMeta
  );

  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader('Content-Disposition', `attachment; filename="soulful-sensory-report-${report.id}.pdf"`);
  res.send(pdf);
});

router.get('/:id/toolkit', authenticate, async (req, res) => {
  const report = await prisma.report.findFirst({
    where: { id: req.params.id },
    include: { patientProfile: { include: { user: true } } },
  });

  if (!report) return res.status(404).json({ error: 'Report not found' });

  const isPatient = report.patientProfile.userId === req.user!.userId;
  const isTherapist = report.patientProfile.therapistId &&
    (await prisma.therapistProfile.findUnique({ where: { id: report.patientProfile.therapistId } }))?.userId === req.user!.userId;
  const isAdmin = req.user!.role === Role.ADMIN;

  if (!isPatient && !isTherapist && !isAdmin) return res.status(403).json({ error: 'Access denied' });

  const scores = JSON.parse(report.scoresJson) as import('../services/scoring').ScoringResult;
  const patientName = `${report.patientProfile.user.firstName} ${report.patientProfile.user.lastName}`;
  const sentimentScores = report.sentimentScoresJson
    ? (JSON.parse(report.sentimentScoresJson) as import('../services/pdfReport').SentimentResult)
    : null;
  const additionalScores = report.additionalScoresJson
    ? (JSON.parse(report.additionalScoresJson) as import('../services/pdfReport').AdditionalScores)
    : null;

  const clinicalStyle = await getClinicalStyleSetting();
  const recommendations = generateReportRecommendations(scores, sentimentScores, additionalScores, clinicalStyle);
  const pdf = await generateToolkitPDF(patientName, recommendations);

  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader('Content-Disposition', `attachment; filename="sensory-toolkit-${report.id}.pdf"`);
  res.send(pdf);
});

router.get('/:id/fhir', authenticate, async (req, res) => {
  const report = await prisma.report.findFirst({
    where: { id: req.params.id },
    include: { patientProfile: { include: { user: true } } },
  });

  if (!report) return res.status(404).json({ error: 'Report not found' });

  const isPatient = report.patientProfile.userId === req.user!.userId;
  const isTherapist = report.patientProfile.therapistId &&
    (await prisma.therapistProfile.findUnique({ where: { id: report.patientProfile.therapistId } }))?.userId === req.user!.userId;
  const isAdmin = req.user!.role === Role.ADMIN;

  if (!isPatient && !isTherapist && !isAdmin) return res.status(403).json({ error: 'Access denied' });

  const scores = JSON.parse(report.scoresJson) as import('../services/scoring').ScoringResult;
  const sentimentScores = report.sentimentScoresJson
    ? (JSON.parse(report.sentimentScoresJson) as import('../services/pdfReport').SentimentResult)
    : null;
  const additionalScores = report.additionalScoresJson
    ? (JSON.parse(report.additionalScoresJson) as Record<string, unknown>)
    : null;

  const bundle = reportToFhirBundle(
    report.id,
    report.patientProfileId,
    report.createdAt.toISOString(),
    scores,
    sentimentScores,
    additionalScores
  );

  res.setHeader('Content-Type', 'application/fhir+json');
  res.json(bundle);
});

router.post('/:id/notes', authenticate, requireRole(Role.THERAPIST), async (req, res) => {
  const { content } = req.body;

  const report = await prisma.report.findFirst({
    where: { id: req.params.id },
    include: { patientProfile: true },
  });

  if (!report) {
    return res.status(404).json({ error: 'Report not found' });
  }

  const tp = await prisma.therapistProfile.findUnique({
    where: { userId: req.user!.userId },
  });

  if (!tp || report.patientProfile.therapistId !== tp.id) {
    return res.status(403).json({ error: 'Not your patient' });
  }

  const note = await prisma.therapistNote.create({
    data: {
      reportId: report.id,
      therapistId: tp.id,
      content: content || '',
    },
  });

  res.status(201).json(note);
});

export { router as reportsRouter };

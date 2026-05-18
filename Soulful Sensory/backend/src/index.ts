import express from 'express';
import path from 'path';
import fs from 'fs';
import cors from 'cors';
import { Role } from '@prisma/client';
import { authRouter } from './routes/auth';
import { usersRouter } from './routes/users';
import { questionsRouter } from './routes/questions';
import { codesRouter } from './routes/codes';
import { questionnaireRouter } from './routes/questionnaire';
import { reportsRouter } from './routes/reports';
import { paymentsRouter, webhookHandler } from './routes/payments';
import { adminRouter } from './routes/admin';
import { staffTodosRouter } from './routes/staffTodos';
import { therapistRouter } from './routes/therapist';
import { moodQuestionsRouter } from './routes/moodQuestions';
import { errorHandler } from './middleware/errorHandler';
import { authenticate, requireRole } from './middleware/auth';
import { generatePDF } from './services/pdfReport';
import { buildSampleReportData, buildSampleStandardizedResponses } from './services/sampleReportData';
import { gatherReportIntegrationInsights } from './services/integrations/gatherReportIntegrations';
import { generateReportRecommendations } from './services/reportRecommendations';
import { ASSESSMENT_IDS } from './config/assessments';
import { buildSampleResponseEvidence } from './services/reportEvidence';
import { PrismaClient } from '@prisma/client';
import { normalizeClinicalStyle } from './config/clinicalStyle';
import {
  computeAdminReportPreview,
  buildWizardState,
} from './services/adminReportPreviewCompute';

const prisma = new PrismaClient();
const app = express();
const PORT = process.env.PORT || 4000;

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

app.use(cors({
  origin: process.env.FRONTEND_URL || 'https://soulfulsensorylab.streblainnovations.com',
  credentials: true
}));

// Stripe webhook needs raw body - must be before express.json()
app.post('/api/payments/webhook', express.raw({ type: 'application/json' }), webhookHandler);

app.use(express.json());

const uploadsRoot = path.join(process.cwd(), 'uploads');
fs.mkdirSync(path.join(uploadsRoot, 'profiles'), { recursive: true });
app.use('/api/uploads', express.static(uploadsRoot));

// Default assessments - paths avoid /admin (Cloudflare WAF may block /api/admin/*)
app.get('/api/settings/default-assessments', authenticate, requireRole(Role.ADMIN), async (_req, res) => {
  const row = await prisma.systemSettings.findUnique({ where: { key: 'default_assessments' } });
  const value = row?.value ?? JSON.stringify(['sensory', 'sentiment']);
  res.json({ assessments: JSON.parse(value) });
});

app.put('/api/settings/default-assessments', authenticate, requireRole(Role.ADMIN), async (req, res) => {
  const { assessments } = req.body;
  if (!assessments || !Array.isArray(assessments) || assessments.length === 0) {
    return res.status(400).json({ error: 'assessments must be a non-empty array' });
  }
  const valid = assessments.filter((id: string) => ASSESSMENT_IDS.includes(id as any));
  if (valid.length === 0) {
    return res.status(400).json({ error: 'No valid assessment IDs' });
  }
  await prisma.systemSettings.upsert({
    where: { key: 'default_assessments' },
    create: { key: 'default_assessments', value: JSON.stringify(valid) },
    update: { value: JSON.stringify(valid) },
  });
  res.json({ success: true });
});

// Report preview - path avoids /admin (Cloudflare WAF may block paths containing "admin")
app.get('/api/report-preview', authenticate, requireRole(Role.ADMIN), async (req, res) => {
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
  });
});

app.post('/api/report-preview', authenticate, requireRole(Role.ADMIN), async (req, res) => {
  try {
    const payload = await computeAdminReportPreview(prisma, req.body);
    const reportVisibleGraphs = await getReportVisibleGraphsSetting();
    res.setHeader('Cache-Control', 'private, no-store');
    res.json({
      ...payload,
      reportVisibleGraphs,
    });
  } catch (e) {
    const msg = e instanceof Error ? e.message : 'Preview failed';
    res.status(400).json({ error: msg });
  }
});

app.post('/api/report-preview/wizard-state', authenticate, requireRole(Role.ADMIN), async (req, res) => {
  try {
    const { assessments, answeredMap, deferredSensoryQuestionIds } = req.body as {
      assessments?: unknown;
      answeredMap?: unknown;
      deferredSensoryQuestionIds?: unknown;
    };
    const map =
      answeredMap && typeof answeredMap === 'object' && !Array.isArray(answeredMap)
        ? (answeredMap as Record<string, number>)
        : {};
    for (const k of Object.keys(map)) {
      if (typeof map[k] !== 'number') delete map[k];
    }
    const deferred =
      Array.isArray(deferredSensoryQuestionIds) && deferredSensoryQuestionIds.length > 0
        ? deferredSensoryQuestionIds.map((s) => String(s)).filter((s) => s.length > 0)
        : [];
    const state = await buildWizardState(prisma, assessments, map, deferred);
    res.setHeader('Cache-Control', 'private, no-store');
    res.json(state);
  } catch (e) {
    const msg = e instanceof Error ? e.message : 'Failed to load wizard state';
    res.status(400).json({ error: msg });
  }
});

// PDF preview - path avoids /admin (Cloudflare WAF may block paths containing "admin")
app.get('/api/report-preview-pdf', authenticate, requireRole(Role.ADMIN), async (req, res) => {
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

app.use('/api/auth', authRouter);
app.use('/api/users', usersRouter);
app.use('/api/questions', questionsRouter);
app.use('/api/codes', codesRouter);
app.use('/api/questionnaire', questionnaireRouter);
app.use('/api/reports', reportsRouter);
app.use('/api/payments', paymentsRouter);
app.use('/api/admin', adminRouter);
app.use('/api/staff', authenticate, requireRole(Role.ADMIN), staffTodosRouter);
app.use('/api/therapist', therapistRouter);
app.use('/api/mood-questions', moodQuestionsRouter);

app.get('/api/health', (_, res) => res.json({ status: 'ok' }));

app.use(errorHandler);

app.listen(PORT, () => {
  console.log(`Soulful Sensory API running on port ${PORT}`);
});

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

const router = Router();
const prisma = new PrismaClient();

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

// Preview JSON - must be before /:id routes
router.get('/preview', authenticate, requireRole(Role.ADMIN), async (req, res) => {
  const assessmentsParam = req.query.assessments as string | undefined;
  const assessments = assessmentsParam
    ? assessmentsParam.split(',').map((s) => s.trim()).filter((id) => ASSESSMENT_IDS.includes(id as any))
    : ['sensory', 'sentiment'];

  const list = assessments.length > 0 ? assessments : ['sensory', 'sentiment'];
  const { scores, sentimentScores, additionalScores } = buildSampleReportData(list);
  const recommendations = generateReportRecommendations(scores, sentimentScores, additionalScores);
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
  const recommendations = generateReportRecommendations(scores, sentimentScores, additionalScores);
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
      const recs = generateReportRecommendations(scores, r.sentimentScoresJson ? JSON.parse(r.sentimentScoresJson) : null, add);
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
    .filter((r) => r.followUpText)
    .map((r) => ({
      questionText: r.question.questionText,
      followUpText: r.followUpText,
    })) ?? [];

  const sentimentScores = report.sentimentScoresJson
    ? JSON.parse(report.sentimentScoresJson)
    : null;

  const additionalScores = report.additionalScoresJson
    ? JSON.parse(report.additionalScoresJson)
    : null;

  const recommendations = generateReportRecommendations(
    scores,
    sentimentScores,
    additionalScores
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

  const recommendations = generateReportRecommendations(
    scores,
    sentimentScores,
    additionalScores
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

  const recommendations = generateReportRecommendations(scores, sentimentScores, additionalScores);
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

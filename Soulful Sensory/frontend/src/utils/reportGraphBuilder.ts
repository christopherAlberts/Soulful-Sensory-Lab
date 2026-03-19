/**
 * Builds an interactive node graph from report data.
 * Nodes: assessments, deductions, insights, recommendations.
 * Edges: links with reasons and justifications.
 */

import type { Node, Edge } from '@xyflow/react';

export type NodeType = 'assessment' | 'sensory' | 'clinical' | 'insight' | 'recommendation' | 'summary';

export interface GraphNodeData extends Record<string, unknown> {
  label: string;
  description?: string;
  value?: string;
  subtype?: string;
  icon?: string;
  riskLevel?: 'critical' | 'high' | 'moderate' | 'low' | 'none';
}

export interface GraphEdgeData extends Record<string, unknown> {
  reason?: string;
  justification?: string;
  weight?: number; // 1-3 for visual strength
}

const LAYOUT = {
  nodeWidth: 200,
  nodeHeight: 80,
  gapX: 80,
  gapY: 60,
};

function id(s: string): string {
  return s.replace(/\s+/g, '-').replace(/[^a-zA-Z0-9-]/g, '').toLowerCase();
}

export function buildReportGraph(report: {
  scores: { categories?: Record<string, { seekingNormalized: number; avoidanceNormalized: number; interpretation: string }>; sensoryQuadrants?: { lowRegistration: number; sensationSeeking: number; sensorySensitivity: number; sensationAvoiding: number; dominantQuadrant: string; interpretation: string } };
  sentimentScores?: { moodLabel: string; overallMood: number; interpretation: string } | null;
  additionalScores?: Record<string, unknown> | null;
  recommendations?: { executiveSummary: string; keyStrengths: string[]; concerns: string[]; treatmentSuggestions: string[]; nextSteps: string[]; sensoryInterventions: string[]; prioritizedRecommendations: string[]; clinicalPriority?: number; clinicalPriorityLabel?: string } | null;
}): { nodes: Node<GraphNodeData>[]; edges: Edge<GraphEdgeData>[] } {
  const nodes: Node<GraphNodeData>[] = [];
  const edges: Edge<GraphEdgeData>[] = [];
  const nodeIds = new Set<string>();
  let layer0Count = 0;
  let layer1Count = 0;
  let layer2Count = 0;

  const addNode = (nid: string, type: NodeType, data: GraphNodeData, layer: number) => {
    const safeId = nid || `node-${type}-${Date.now()}-${Math.random().toString(36).slice(2)}`;
    if (nodeIds.has(safeId)) return safeId;
    nodeIds.add(safeId);
    const col = layer === 0 ? layer0Count++ : layer === 1 ? layer1Count++ : layer2Count++;
    const x = layer * (LAYOUT.nodeWidth + LAYOUT.gapX) + 50;
    const y = col * (LAYOUT.nodeHeight + LAYOUT.gapY) + 50;
    nodes.push({
      id: safeId,
      type: 'default',
      position: { x, y },
      data: { ...data, subtype: type },
    });
    return safeId;
  };

  const addEdge = (source: string, target: string, reason?: string, weight = 1) => {
    const eid = `e-${source}-${target}`;
    if (edges.some((e) => e.id === eid)) return;
    edges.push({
      id: eid,
      source,
      target,
      label: reason,
      data: { reason, justification: reason, weight },
      type: 'smoothstep',
    });
  };

  // --- Summary node (center) ---
  const summaryId = addNode('summary', 'summary', {
    label: 'Report Summary',
    description: report.recommendations?.executiveSummary || 'Sensory profile and mental health assessment.',
    icon: '📋',
  }, 1);

  // --- Sensory quadrant ---
  if (report.scores.sensoryQuadrants) {
    const q = report.scores.sensoryQuadrants;
    const quadId = addNode('sensory-quadrant', 'sensory', {
      label: `Dominant: ${q.dominantQuadrant.replace(/([A-Z])/g, ' $1').trim()}`,
      value: `LR:${q.lowRegistration} SS:${q.sensationSeeking} Sens:${q.sensorySensitivity} SA:${q.sensationAvoiding}`,
      description: q.interpretation,
      icon: '🧠',
    }, 0);
    addEdge(quadId, summaryId, 'Sensory profile informs overall assessment');
  }

  const hasQuadrant = !!report.scores.sensoryQuadrants;
  const cats = report.scores.categories || {};
  for (const [cat, s] of Object.entries(cats)) {
    const label = cat.replace(/([A-Z])/g, ' $1').trim();
    const catId = addNode(`sensory-${cat}`, 'sensory', {
      label: `${label}`,
      value: `Seek: ${Math.round(s.seekingNormalized)}% | Avoid: ${Math.round(s.avoidanceNormalized)}%`,
      description: s.interpretation,
      icon: '👁️',
    }, 0);
    if (hasQuadrant) addEdge(catId, 'sensory-quadrant', 'Category scores feed into quadrant model');
    else addEdge(catId, summaryId, 'Sensory category contributes to assessment');
  }

  // --- Mood ---
  if (report.sentimentScores) {
    const m = report.sentimentScores;
    const moodId = addNode('mood', 'assessment', {
      label: `Mood: ${m.moodLabel.charAt(0).toUpperCase() + m.moodLabel.slice(1)}`,
      value: `${m.overallMood}`,
      description: m.interpretation,
      icon: '💭',
    }, 0);
    addEdge(moodId, summaryId, 'Mood contributes to mental health picture');
  }

  // --- Additional assessments ---
  const as = report.additionalScores || {};
  const assessmentMap: Record<string, string> = {};

  const scalarAssessments: [string, string, (v: unknown) => string][] = [
    ['phq9', 'PHQ-9 (Depression)', (v: unknown) => `${(v as { total?: number })?.total ?? 0}/27`],
    ['gad7', 'GAD-7 (Anxiety)', (v: unknown) => `${(v as { total?: number })?.total ?? 0}/21`],
    ['pss4', 'PSS-4 (Stress)', (v: unknown) => `${(v as { total?: number })?.total ?? 0}/16`],
    ['who5', 'WHO-5 (Well-being)', (v: unknown) => `${(v as { index?: number })?.index ?? 0}/100`],
    ['k10', 'K10 (Distress)', (v: unknown) => `${(v as { total?: number })?.total ?? 0}/50`],
    ['cdrisc10', 'CD-RISC-10 (Resilience)', (v: unknown) => `${(v as { total?: number })?.total ?? 0}/40`],
    ['rosenberg', 'Rosenberg (Self-Esteem)', (v: unknown) => `${(v as { total?: number })?.total ?? 0}/30`],
    ['pcl5', 'PCL-5 (PTSD)', (v: unknown) => `${(v as { total?: number })?.total ?? 0}/80`],
    ['ace', 'ACE (Trauma)', (v: unknown) => `${(v as { total?: number })?.total ?? 0}/10`],
    ['eq5d', 'EQ-5D-5L', (v: unknown) => `${(v as { indexScore?: number })?.indexScore ?? 0}/100`],
    ['isi', 'ISI (Insomnia)', (v: unknown) => `${(v as { total?: number })?.total ?? 0}/28`],
    ['overload', 'Sensory Overload', (v: unknown) => `${(v as { total?: number })?.total ?? 0}/20`],
    ['burnout', 'Burnout Brief', (v: unknown) => `${(v as { total?: number })?.total ?? 0}/30`],
  ];

  for (const [key, label, fmt] of scalarAssessments) {
    const v = as[key];
    if (!v) continue;
    const aid = addNode(`assess-${key}`, 'assessment', {
      label,
      value: fmt(v),
      description: (v as { interpretation?: string })?.interpretation,
      icon: '📊',
    }, 0);
    assessmentMap[key] = aid;
    addEdge(aid, summaryId, 'Assessment score informs recommendations');
  }

  // --- Clinical flags (deductions) ---
  const flags = as.clinicalFlags as { suicideRisk?: boolean; probablePtsd?: boolean; highAce?: boolean; combinedAnxietyDepression?: boolean } | undefined;
  if (flags) {
    const flagEntries: [boolean, string, string, 'critical' | 'high' | 'moderate'][] = [
      [!!flags.suicideRisk, 'Suicide risk', 'PHQ-9 item 9 endorsed — immediate assessment required', 'critical'],
      [!!flags.probablePtsd, 'Probable PTSD', 'PCL-5 score suggests PTSD — diagnostic assessment recommended', 'high'],
      [!!flags.highAce, 'High ACE', 'ACE ≥4 — trauma-informed approach recommended', 'high'],
      [!!flags.combinedAnxietyDepression, 'Anxiety + Depression', 'PHQ-9 and GAD-7 both elevated — combined treatment planning', 'moderate'],
    ];
    for (const [active, label, reason, risk] of flagEntries) {
      if (!active) continue;
      const fid = addNode(`flag-${id(label)}`, 'clinical', { label, description: reason, riskLevel: risk, icon: '⚠️' }, 1);
      addEdge(summaryId, fid, reason);
      if (label === 'Suicide risk' && assessmentMap.phq9) addEdge(assessmentMap.phq9, fid, 'PHQ-9 item 9 (suicidal ideation)', 3);
      if (label === 'Probable PTSD' && assessmentMap.pcl5) addEdge(assessmentMap.pcl5, fid, 'PCL-5 probable PTSD threshold', 2);
      if (label === 'High ACE' && assessmentMap.ace) addEdge(assessmentMap.ace, fid, 'ACE score ≥4', 2);
      if (label === 'Anxiety + Depression' && (assessmentMap.phq9 || assessmentMap.gad7)) {
        if (assessmentMap.phq9) addEdge(assessmentMap.phq9, fid, 'PHQ-9 ≥10');
        if (assessmentMap.gad7) addEdge(assessmentMap.gad7, fid, 'GAD-7 ≥10');
      }
    }
  }

  // --- Composite mental health ---
  const composite = as.compositeMentalHealth as { index?: number; interpretation?: string; components?: string[] } | undefined;
  if (composite?.index != null) {
    const cid = addNode('composite', 'assessment', {
      label: `Composite Mental Health: ${composite.index}/100`,
      description: composite.interpretation,
      value: `Based on: ${(composite.components || []).join(', ')}`,
      icon: '📈',
    }, 0);
    addEdge(cid, summaryId, 'Composite index summarizes multiple assessments');
  }

  // --- Sensory–mental health insights ---
  const correlation = as.sensoryMentalHealthCorrelation as { insights?: string[] } | undefined;
  if (correlation?.insights?.length && hasQuadrant) {
    for (let i = 0; i < correlation.insights.length; i++) {
      const ins = correlation.insights[i];
      const iid = addNode(`insight-${i}`, 'insight', {
        label: ins.slice(0, 60) + (ins.length > 60 ? '…' : ''),
        description: ins,
        icon: '💡',
      }, 1);
      addEdge('sensory-quadrant', iid, 'Cross-assessment pattern detected');
      addEdge(iid, summaryId, 'Insight informs recommendations');
    }
  }

  // --- Recommendations ---
  const recs = report.recommendations;
  if (recs) {
    const allRecs = [
      ...(recs.prioritizedRecommendations || []),
      ...(recs.concerns || []).slice(0, 3),
      ...(recs.treatmentSuggestions || []).slice(0, 3),
      ...(recs.sensoryInterventions || []).slice(0, 3),
      ...(recs.nextSteps || []).slice(0, 2),
    ];
    const seen = new Set<string>();
    for (let i = 0; i < Math.min(allRecs.length, 12); i++) {
      const r = allRecs[i];
      const rkey = r.slice(0, 50);
      if (seen.has(rkey)) continue;
      seen.add(rkey);
      const rid = addNode(`rec-${i}`, 'recommendation', {
        label: r.slice(0, 80) + (r.length > 80 ? '…' : ''),
        description: r,
        icon: '✓',
      }, 2);
      addEdge(summaryId, rid, 'Derived from assessment and clinical reasoning');
    }
  }

  // Apply simple force-directed-like spread for readability
  const layers = [[], [] as string[], [] as string[]];
  nodes.forEach((n) => {
    const sub = (n.data as GraphNodeData).subtype;
    if (sub === 'summary') layers[1].push(n.id);
    else if (sub === 'recommendation') layers[2].push(n.id);
    else if (sub === 'clinical' || sub === 'insight') layers[1].push(n.id);
    else layers[0].push(n.id);
  });

  let y0 = 0;
  layers[0].forEach((nid, i) => {
    const n = nodes.find((x) => x.id === nid);
    if (n) n.position = { x: 50, y: 50 + i * (LAYOUT.nodeHeight + LAYOUT.gapY) };
    y0 = Math.max(y0, 50 + i * (LAYOUT.nodeHeight + LAYOUT.gapY));
  });
  let y1 = 0;
  layers[1].forEach((nid, i) => {
    const n = nodes.find((x) => x.id === nid);
    if (n) n.position = { x: 350, y: 50 + i * (LAYOUT.nodeHeight + LAYOUT.gapY) };
    y1 = Math.max(y1, 50 + i * (LAYOUT.nodeHeight + LAYOUT.gapY));
  });
  layers[2].forEach((nid, i) => {
    const n = nodes.find((x) => x.id === nid);
    if (n) n.position = { x: 650, y: 50 + i * (LAYOUT.nodeHeight + LAYOUT.gapY) };
  });

  return { nodes, edges };
}

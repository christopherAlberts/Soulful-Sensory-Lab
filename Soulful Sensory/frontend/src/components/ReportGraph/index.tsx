import { useCallback, useEffect, useMemo, useState, useRef } from 'react';
import {
  ReactFlow,
  Controls,
  MiniMap,
  Background,
  BackgroundVariant,
  useNodesState,
  useEdgesState,
  useReactFlow,
  ReactFlowProvider,
  type Node,
} from '@xyflow/react';
import '@xyflow/react/dist/style.css';
import { toPng, toSvg } from 'html-to-image';
import ReportGraphNode from './ReportGraphNode';
import { buildReportGraph } from '../../utils/reportGraphBuilder';
import { getLayoutedElements } from '../../utils/getLayoutedElements';
import { getRadialLayout } from '../../utils/getRadialLayout';
import type { GraphNodeData } from '../../utils/reportGraphBuilder';
import styles from './ReportGraph.module.css';

const nodeTypes = { default: ReportGraphNode };

const NODE_TYPE_LABELS: Record<string, string> = {
  assessment: 'Assessment',
  sensory: 'Sensory',
  clinical: 'Clinical',
  insight: 'Insight',
  recommendation: 'Recommendation',
  summary: 'Summary',
};

const NODE_TYPE_COLORS: Record<string, string> = {
  assessment: '#0d9488',
  sensory: '#14b8a6',
  clinical: '#dc2626',
  insight: '#f59e0b',
  recommendation: '#7dd3a0',
  summary: '#0f766e',
};

const STORY_STEPS = [
  { title: 'Welcome', text: 'This graph shows how assessment results connect to clinical deductions and recommendations. Click nodes to explore.' },
  { title: 'Node Types', text: 'Assessment nodes (teal) show scores. Clinical nodes (red) flag concerns. Recommendations (green) suggest next steps.' },
  { title: 'Explore', text: 'Double-click a node to focus on it. Use the search to filter. Try different layouts!' },
];

interface ReportGraphProps {
  report: {
    scores: { categories?: Record<string, { seekingNormalized: number; avoidanceNormalized: number; interpretation: string }>; sensoryQuadrants?: { lowRegistration: number; sensationSeeking: number; sensorySensitivity: number; sensationAvoiding: number; dominantQuadrant: string; interpretation: string } };
    sentimentScores?: { moodLabel: string; overallMood: number; interpretation: string } | null;
    additionalScores?: Record<string, unknown> | null;
    recommendations?: { executiveSummary: string; keyStrengths: string[]; concerns: string[]; treatmentSuggestions: string[]; nextSteps: string[]; sensoryInterventions: string[]; prioritizedRecommendations: string[]; clinicalPriority?: number; clinicalPriorityLabel?: string } | null;
  };
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type AnyNode = Node<any>;

function ReportGraphInner({ report }: ReportGraphProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [selectedNode, setSelectedNode] = useState<AnyNode | null>(null);
  const [layoutMode, setLayoutMode] = useState<'lr' | 'tb' | 'radial'>('lr');
  const [viewPreset, setViewPreset] = useState<'all' | 'clinical' | 'sensory' | 'recommendations'>('all');
  const [searchText, setSearchText] = useState('');
  const [typeFilter, setTypeFilter] = useState<string>('all');
  const [darkMode, setDarkMode] = useState(false);
  const [storyStep, setStoryStep] = useState<number | null>(null);
  const { fitView, getNodes, getEdges } = useReactFlow();

  const { nodes: initialNodes, edges: initialEdges } = useMemo(
    () => buildReportGraph(report),
    [report]
  );

  const { nodes: layoutedNodes, edges: layoutedEdges } = useMemo(() => {
    if (layoutMode === 'radial') {
      return getRadialLayout(initialNodes as AnyNode[], initialEdges);
    }
    return getLayoutedElements(initialNodes as AnyNode[], initialEdges, layoutMode === 'tb' ? 'TB' : 'LR');
  }, [initialNodes, initialEdges, layoutMode]);

  const [nodes, setNodes, onNodesChange] = useNodesState(layoutedNodes);
  const [edges, setEdges, onEdgesChange] = useEdgesState(layoutedEdges);

  const filteredNodes = useMemo(() => {
    let out = layoutedNodes;
    if (viewPreset !== 'all') {
      out = out.filter((n) => {
        const sub = (n.data as GraphNodeData).subtype;
        if (viewPreset === 'clinical') return sub === 'clinical' || sub === 'summary';
        if (viewPreset === 'sensory') return sub === 'sensory' || sub === 'summary';
        if (viewPreset === 'recommendations') return sub === 'recommendation' || sub === 'summary';
        return true;
      });
    }
    if (typeFilter !== 'all') {
      out = out.filter((n) => (n.data as GraphNodeData).subtype === typeFilter);
    }
    if (searchText.trim()) {
      const q = searchText.toLowerCase();
      out = out.filter((n) => {
        const d = n.data as GraphNodeData;
        return d.label?.toLowerCase().includes(q) || d.description?.toLowerCase().includes(q) || d.value?.toLowerCase().includes(q);
      });
    }
    return out;
  }, [layoutedNodes, viewPreset, typeFilter, searchText]);

  const filteredEdges = useMemo(() => {
    const nodeIds = new Set(filteredNodes.map((n) => n.id));
    return layoutedEdges.filter((e) => nodeIds.has(e.source) && nodeIds.has(e.target));
  }, [layoutedEdges, filteredNodes]);

  useEffect(() => {
    setNodes(filteredNodes);
    setEdges(filteredEdges);
  }, [filteredNodes, filteredEdges, setNodes, setEdges]);

  const onNodeClick = useCallback((_: React.MouseEvent, node: AnyNode) => {
    setSelectedNode(node);
    const allEdges = getEdges();
    const connected = new Set<string>([node.id]);
    let changed = true;
    while (changed) {
      changed = false;
      allEdges.forEach((e) => {
        if (connected.has(e.source) || connected.has(e.target)) {
          if (!connected.has(e.source)) { connected.add(e.source); changed = true; }
          if (!connected.has(e.target)) { connected.add(e.target); changed = true; }
        }
      });
    }
    const allNodes = getNodes();
    setNodes(allNodes.map((n) => ({
      ...n,
      className: connected.has(n.id) ? '' : styles.dimmed,
    })));
    setEdges(allEdges.map((e) => ({
      ...e,
      className: connected.has(e.source) && connected.has(e.target) ? styles.highlight : styles.dimmed,
    })));
  }, [getNodes, getEdges, setNodes, setEdges]);

  const onNodeDoubleClick = useCallback((_: React.MouseEvent, node: AnyNode) => {
    setTimeout(() => fitView({ nodes: [node], padding: 0.3, duration: 400 }), 50);
  }, [fitView]);

  const onPaneClick = useCallback(() => {
    setSelectedNode(null);
    setNodes(getNodes().map((n) => ({ ...n, className: undefined })));
    setEdges(getEdges().map((e) => ({ ...e, className: undefined })));
  }, [getNodes, getEdges, setNodes, setEdges]);

  const handleFitView = useCallback(() => {
    fitView({ padding: 0.2, duration: 300 });
  }, [fitView]);

  const handleExportPng = useCallback(() => {
    const el = document.querySelector('.react-flow');
    if (!el) return;
    toPng(el as HTMLElement, { backgroundColor: darkMode ? '#1e293b' : '#f8fafc' }).then((dataUrl) => {
      const a = document.createElement('a');
      a.href = dataUrl;
      a.download = 'report-graph.png';
      a.click();
    });
  }, [darkMode]);

  const handleExportSvg = useCallback(() => {
    const el = document.querySelector('.react-flow');
    if (!el) return;
    toSvg(el as HTMLElement, { backgroundColor: darkMode ? '#1e293b' : '#f8fafc' }).then((dataUrl) => {
      const a = document.createElement('a');
      a.href = dataUrl;
      a.download = 'report-graph.svg';
      a.click();
    });
  }, [darkMode]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if (e.key === 'f' || e.key === 'F') { e.preventDefault(); handleFitView(); }
      if (e.key === 'Escape') { onPaneClick(); }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [handleFitView, onPaneClick]);


  const finishTour = useCallback(() => {
    setStoryStep(null);
    localStorage.setItem('reportGraphTourSeen', '1');
  }, []);

  return (
    <div className={styles.graphSection} ref={containerRef}>
      <div className={styles.toolbar}>
        <div className={styles.searchWrap}>
          <input
            type="text"
            className={styles.searchInput}
            placeholder="Search nodes..."
            value={searchText}
            onChange={(e) => setSearchText(e.target.value)}
          />
        </div>
        <select value={typeFilter} onChange={(e) => setTypeFilter(e.target.value)} className={styles.toolbarBtn}>
          <option value="all">All types</option>
          {Object.entries(NODE_TYPE_LABELS).map(([k, v]) => (
            <option key={k} value={k}>{v}</option>
          ))}
        </select>
        <select value={viewPreset} onChange={(e) => setViewPreset(e.target.value as typeof viewPreset)} className={styles.toolbarBtn}>
          <option value="all">All</option>
          <option value="clinical">Clinical</option>
          <option value="sensory">Sensory</option>
          <option value="recommendations">Recommendations</option>
        </select>
        <select value={layoutMode} onChange={(e) => setLayoutMode(e.target.value as typeof layoutMode)} className={styles.toolbarBtn}>
          <option value="lr">Left→Right</option>
          <option value="tb">Top→Bottom</option>
          <option value="radial">Radial</option>
        </select>
        <button type="button" className={styles.toolbarBtn} onClick={handleFitView} title="Fit view (F)">
          Fit
        </button>
        <button type="button" className={styles.toolbarBtn} onClick={() => setDarkMode((d) => !d)}>
          {darkMode ? '☀️' : '🌙'}
        </button>
        <button type="button" className={styles.toolbarBtn} onClick={handleExportPng}>
          Export PNG
        </button>
        <button type="button" className={styles.toolbarBtn} onClick={handleExportSvg}>
          Export SVG
        </button>
        <button type="button" className={styles.toolbarBtn} onClick={() => setStoryStep(0)}>
          Tour
        </button>
      </div>
      <div className={`${styles.container} ${darkMode ? styles.containerDark : ''}`}>
        <ReactFlow
          nodes={nodes}
          edges={edges}
          onNodesChange={onNodesChange}
          onEdgesChange={onEdgesChange}
          onNodeClick={onNodeClick}
          onNodeDoubleClick={onNodeDoubleClick}
          onPaneClick={onPaneClick}
          nodeTypes={nodeTypes}
          fitView
          fitViewOptions={{ padding: 0.2 }}
          minZoom={0.2}
          maxZoom={1.5}
          defaultEdgeOptions={{
            type: 'smoothstep',
            labelBgStyle: { fill: darkMode ? 'rgba(30,41,59,0.95)' : 'rgba(255,255,255,0.95)' },
            labelBgPadding: [6, 4] as [number, number],
            labelBgBorderRadius: 4,
            labelStyle: { fontSize: 10, fill: darkMode ? '#94a3b8' : '#475569' },
          }}
        >
          <Controls />
          <MiniMap
            nodeColor={(n) => {
              const sub = (n.data as Record<string, unknown>)?.subtype as string | undefined;
              return NODE_TYPE_COLORS[sub || ''] || '#94a3b8';
            }}
          />
          <Background variant={BackgroundVariant.Dots} gap={16} size={1} />
          <div className={styles.legend}>
            {Object.entries(NODE_TYPE_LABELS).map(([k, v]) => (
              <div key={k} className={styles.legendItem}>
                <span className={styles.legendDot} style={{ backgroundColor: NODE_TYPE_COLORS[k] || '#94a3b8' }} />
                {v}
              </div>
            ))}
          </div>
        </ReactFlow>
      </div>
      {storyStep !== null && (
        <div className={styles.storyOverlay} onClick={() => setStoryStep((s) => (s !== null && s < STORY_STEPS.length - 1 ? s + 1 : null))}>
          <div className={styles.storyCard} onClick={(e) => e.stopPropagation()}>
            <h3>{STORY_STEPS[storyStep].title}</h3>
            <p>{STORY_STEPS[storyStep].text}</p>
            <div className={styles.storyNav}>
              <button type="button" className={styles.toolbarBtn} onClick={finishTour}>
                Skip
              </button>
              {storyStep < STORY_STEPS.length - 1 ? (
                <button type="button" className={styles.toolbarBtn} onClick={() => setStoryStep(storyStep + 1)}>
                  Next
                </button>
              ) : (
                <button type="button" className={styles.toolbarBtn} onClick={finishTour}>
                  Done
                </button>
              )}
            </div>
          </div>
        </div>
      )}
      {selectedNode && (
        <div className={styles.detailPanel}>
          <h3>{(selectedNode.data as GraphNodeData).label}</h3>
          {(selectedNode.data as GraphNodeData).value && <p><strong>Value:</strong> {(selectedNode.data as GraphNodeData).value}</p>}
          {(selectedNode.data as GraphNodeData).description && (
            <p>{(selectedNode.data as GraphNodeData).description}</p>
          )}
        </div>
      )}
    </div>
  );
}

export default function ReportGraph(props: ReportGraphProps) {
  return (
    <ReactFlowProvider>
      <ReportGraphInner {...props} />
    </ReactFlowProvider>
  );
}

import { memo } from 'react';
import { Handle, Position, type NodeProps } from '@xyflow/react';
import type { GraphNodeData } from '../../utils/reportGraphBuilder';
import styles from './ReportGraph.module.css';

const COLORS: Record<string, string> = {
  assessment: '#0d9488',
  sensory: '#14b8a6',
  clinical: '#dc2626',
  insight: '#f59e0b',
  recommendation: '#7dd3a0',
  summary: '#0f766e',
};

const RISK_STYLES: Record<string, string> = {
  critical: styles.riskCritical,
  high: styles.riskHigh,
  moderate: styles.riskModerate,
  low: styles.riskLow,
};

function ReportGraphNode({ data, selected }: NodeProps) {
  const d = data as GraphNodeData;
  const subtype = d.subtype || 'assessment';
  const color = COLORS[subtype] || '#64748b';
  const riskClass = d.riskLevel && d.riskLevel !== 'none' ? RISK_STYLES[d.riskLevel] : '';

  return (
    <div
      className={`${styles.node} ${styles[`node_${subtype}`]} ${selected ? styles.nodeSelected : ''} ${riskClass}`}
      style={{ borderColor: color }}
    >
      <Handle type="target" position={Position.Left} className={styles.handle} />
      <div className={styles.nodeHeader} style={{ background: `linear-gradient(135deg, ${color}25 0%, ${color}10 100%)` }}>
        {d.icon && <span className={styles.nodeIcon}>{d.icon}</span>}
        <span className={styles.nodeLabel}>{d.label}</span>
        {d.riskLevel && d.riskLevel !== 'none' && (
          <span className={`${styles.riskBadge} ${styles[`riskBadge_${d.riskLevel}`]}`}>
            {d.riskLevel}
          </span>
        )}
      </div>
      {d.value && (
        <div className={styles.nodeValue}>{d.value}</div>
      )}
      {d.description && (
        <div className={styles.nodeDesc} title={d.description}>
          {d.description.length > 80 ? d.description.slice(0, 80) + '…' : d.description}
        </div>
      )}
      <Handle type="source" position={Position.Right} className={styles.handle} />
    </div>
  );
}

export default memo(ReportGraphNode);

import { Position, type Node, type Edge } from '@xyflow/react';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type AnyNode = Node<any>;

/** Radial layout: summary at center, others in rings by layer */
export function getRadialLayout(nodes: Node[], edges: Edge[]): { nodes: Node[]; edges: Edge[] } {
  const centerX = 400;
  const centerY = 300;
  const ringRadius = 180;

  const byLayer: Record<number, Node[]> = { 0: [], 1: [], 2: [] };
  let summaryNode: AnyNode | null = null;
  nodes.forEach((n) => {
    const sub = (n.data as Record<string, unknown>)?.subtype as string | undefined;
    if (sub === 'summary') summaryNode = n;
    else if (sub === 'recommendation') byLayer[2].push(n);
    else if (sub === 'clinical' || sub === 'insight') byLayer[1].push(n);
    else byLayer[0].push(n);
  });

  const layouted: Node[] = [];
  const NODE_W = 220;
  const NODE_H = 90;

  // Summary at center
  if (summaryNode) {
    layouted.push(Object.assign({}, summaryNode, {
      position: { x: centerX - NODE_W / 2, y: centerY - NODE_H / 2 },
      sourcePosition: Position.Right,
      targetPosition: Position.Left,
    }));
  }

  // Layer 1 (clinical, insight) - inner ring
  const n1 = byLayer[1].length;
  byLayer[1].forEach((n, i) => {
    const angle = (i / Math.max(1, n1)) * Math.PI * 1.6 - Math.PI * 0.8;
    const x = centerX + Math.cos(angle) * ringRadius * 0.6 - NODE_W / 2;
    const y = centerY + Math.sin(angle) * ringRadius * 0.6 - NODE_H / 2;
    layouted.push({ ...n, position: { x, y }, sourcePosition: Position.Right, targetPosition: Position.Left });
  });

  // Layer 0 (inputs) - middle ring
  const n0 = byLayer[0].length;
  byLayer[0].forEach((n, i) => {
    const angle = (i / Math.max(1, n0)) * Math.PI * 1.8 - Math.PI * 0.9;
    const x = centerX + Math.cos(angle) * ringRadius * 1.2 - NODE_W / 2;
    const y = centerY + Math.sin(angle) * ringRadius * 1.2 - NODE_H / 2;
    layouted.push({ ...n, position: { x, y }, sourcePosition: Position.Right, targetPosition: Position.Left });
  });

  // Layer 2 (recommendations) - outer ring
  const n2 = byLayer[2].length;
  byLayer[2].forEach((n, i) => {
    const angle = (i / Math.max(1, n2)) * Math.PI * 1.6 - Math.PI * 0.8;
    const x = centerX + Math.cos(angle) * ringRadius * 2 - NODE_W / 2;
    const y = centerY + Math.sin(angle) * ringRadius * 2 - NODE_H / 2;
    layouted.push({ ...n, position: { x, y }, sourcePosition: Position.Right, targetPosition: Position.Left });
  });

  return { nodes: layouted, edges };
}

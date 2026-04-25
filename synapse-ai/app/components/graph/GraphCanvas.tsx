'use client';

import { useCallback, useMemo, useRef } from 'react';
import ReactFlow, {
  Background,
  Controls,
  MiniMap,
  addEdge,
  useNodesState,
  useEdgesState,
  Connection,
  Edge,
  Node,
  BackgroundVariant,
  Panel,
  MarkerType,
} from 'reactflow';
import 'reactflow/dist/style.css';
import { useSynapseStore } from '../../store/synapseStore';
import SkillNodeComponent from './SkillNode';
import { SkillNode } from '../../types';
import { PROGRESS_COLORS } from '../../lib/graph';
import { Plus } from 'lucide-react';

const nodeTypes = { skillNode: SkillNodeComponent };

const defaultEdgeOptions = {
  animated: true,
  style: { stroke: '#06b6d4', strokeWidth: 2 },
  markerEnd: { type: MarkerType.ArrowClosed, color: '#06b6d4' },
};

function toFlowNode(skill: SkillNode): Node<SkillNode> {
  return {
    id: skill.id,
    type: 'skillNode',
    position: { x: 0, y: 0 },
    data: skill,
  };
}

export default function GraphCanvas() {
  const { nodes: storeNodes, edges: storeEdges, addEdge: storeAddEdge, openSidebar } = useSynapseStore();

  // Build stable layout positions by assigning grid positions based on topological order
  const flowNodes: Node<SkillNode>[] = useMemo(() => {
    // Compute positions using a simple layered layout
    const inDegree: Record<string, number> = {};
    const adjacency: Record<string, string[]> = {};
    for (const n of storeNodes) { inDegree[n.id] = 0; adjacency[n.id] = []; }
    for (const e of storeEdges) {
      if (inDegree[e.target] !== undefined) inDegree[e.target]++;
      if (adjacency[e.source]) adjacency[e.source].push(e.target);
    }

    // BFS layers
    const layers: string[][] = [];
    const queue = storeNodes.filter((n) => inDegree[n.id] === 0).map((n) => n.id);
    const visited = new Set<string>();
    let currentLayer = [...queue];
    while (currentLayer.length > 0) {
      layers.push(currentLayer);
      for (const id of currentLayer) visited.add(id);
      const nextLayer: string[] = [];
      for (const id of currentLayer) {
        for (const neighbor of adjacency[id]) {
          if (!visited.has(neighbor)) {
            nextLayer.push(neighbor);
            visited.add(neighbor);
          }
        }
      }
      currentLayer = [...new Set(nextLayer)];
    }
    // Add any remaining nodes (in case of cycles or isolated)
    const remaining = storeNodes.filter((n) => !visited.has(n.id));
    if (remaining.length > 0) layers.push(remaining.map((n) => n.id));

    const positions: Record<string, { x: number; y: number }> = {};
    const LAYER_WIDTH = 280;
    const NODE_HEIGHT = 160;
    layers.forEach((layer, layerIdx) => {
      layer.forEach((id, nodeIdx) => {
        positions[id] = {
          x: layerIdx * LAYER_WIDTH + 50,
          y: nodeIdx * NODE_HEIGHT + 50 - ((layer.length - 1) * NODE_HEIGHT) / 2,
        };
      });
    });

    return storeNodes.map((skill) => ({
      id: skill.id,
      type: 'skillNode',
      position: positions[skill.id] ?? { x: Math.random() * 400 + 50, y: Math.random() * 300 + 50 },
      data: skill,
    }));
  }, [storeNodes, storeEdges]);

  const flowEdges = useMemo(() =>
    storeEdges.map((e) => ({
      id: e.id,
      source: e.source,
      target: e.target,
      label: e.label,
      animated: true,
      style: { stroke: '#06b6d4', strokeWidth: 2 },
      markerEnd: { type: MarkerType.ArrowClosed, color: '#06b6d4' },
    })),
    [storeEdges]
  );

  const onConnect = useCallback(
    (params: Connection) => {
      if (params.source && params.target) {
        const ok = storeAddEdge(params.source, params.target);
        if (!ok) {
          alert('Cannot create this connection: it would create a cycle or already exists.');
        }
      }
    },
    [storeAddEdge]
  );

  return (
    <div className="w-full h-full bg-gray-950 relative">
      <ReactFlow
        nodes={flowNodes}
        edges={flowEdges}
        onConnect={onConnect}
        nodeTypes={nodeTypes}
        defaultEdgeOptions={defaultEdgeOptions}
        fitView
        fitViewOptions={{ padding: 0.2 }}
        deleteKeyCode={null}
        proOptions={{ hideAttribution: true }}
      >
        <Background
          variant={BackgroundVariant.Dots}
          color="#1f2937"
          gap={20}
          size={1}
        />
        <Controls className="!bg-gray-800 !border-gray-700 [&_button]:!bg-gray-800 [&_button]:!border-gray-700 [&_button]:!text-gray-300 [&_button:hover]:!bg-gray-700" />
        <MiniMap
          nodeColor={(node) => {
            const skill = node.data as SkillNode;
            return PROGRESS_COLORS[skill?.progress ?? 'not_started'];
          }}
          className="!bg-gray-900 !border-gray-700"
          maskColor="rgba(0,0,0,0.6)"
        />
        <Panel position="top-right">
          <button
            onClick={() => openSidebar('add')}
            className="flex items-center gap-2 px-4 py-2 bg-cyan-600 hover:bg-cyan-500 text-white rounded-lg text-sm font-medium shadow-lg transition-colors"
          >
            <Plus size={16} />
            Add Skill
          </button>
        </Panel>

        {storeNodes.length === 0 && (
          <Panel position="top-center">
            <div className="mt-20 text-center pointer-events-none">
              <p className="text-gray-500 text-lg font-medium">Your learning graph is empty</p>
              <p className="text-gray-600 text-sm mt-1">
                Click &quot;Add Skill&quot; or &quot;Load Demo&quot; to get started
              </p>
            </div>
          </Panel>
        )}
      </ReactFlow>
    </div>
  );
}

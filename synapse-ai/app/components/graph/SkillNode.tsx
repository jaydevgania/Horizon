'use client';

import { memo, useCallback } from 'react';
import { Handle, Position, NodeProps } from 'reactflow';
import { SkillNode, ProgressState } from '../../types';
import { useSynapseStore } from '../../store/synapseStore';
import { CheckCircle, Clock, Circle, Pencil, Trash2 } from 'lucide-react';
import clsx from 'clsx';

const CATEGORY_COLORS: Record<string, string> = {
  programming: 'from-blue-600 to-blue-500',
  mathematics: 'from-purple-600 to-purple-500',
  science: 'from-green-600 to-green-500',
  design: 'from-pink-600 to-pink-500',
  language: 'from-yellow-600 to-yellow-500',
  business: 'from-orange-600 to-orange-500',
  other: 'from-gray-600 to-gray-500',
};

const DIFFICULTY_BADGE: Record<string, string> = {
  beginner: 'bg-green-100 text-green-700',
  intermediate: 'bg-blue-100 text-blue-700',
  advanced: 'bg-orange-100 text-orange-700',
  expert: 'bg-red-100 text-red-700',
};

const PROGRESS_ICON: Record<ProgressState, React.ReactNode> = {
  not_started: <Circle size={16} className="text-gray-400" />,
  in_progress: <Clock size={16} className="text-amber-400" />,
  completed: <CheckCircle size={16} className="text-emerald-400" />,
};

const PROGRESS_RING: Record<ProgressState, string> = {
  not_started: 'ring-gray-500/40',
  in_progress: 'ring-amber-400/70',
  completed: 'ring-emerald-400/70',
};

function SkillNodeComponent({ data, selected }: NodeProps<SkillNode>) {
  const { openSidebar, deleteNode } = useSynapseStore();

  const handleEdit = useCallback(
    (e: React.MouseEvent) => {
      e.stopPropagation();
      openSidebar('edit', data.id);
    },
    [data.id, openSidebar]
  );

  const handleDelete = useCallback(
    (e: React.MouseEvent) => {
      e.stopPropagation();
      if (confirm(`Delete skill "${data.name}"?`)) {
        deleteNode(data.id);
      }
    },
    [data.id, data.name, deleteNode]
  );

  const gradient = CATEGORY_COLORS[data.category] ?? CATEGORY_COLORS.other;

  return (
    <div
      className={clsx(
        'relative bg-gray-900 rounded-xl shadow-xl min-w-[180px] max-w-[220px] overflow-hidden',
        'ring-2 transition-all duration-200',
        selected ? 'ring-cyan-400 shadow-cyan-400/30' : PROGRESS_RING[data.progress]
      )}
    >
      {/* Top gradient bar */}
      <div className={clsx('h-1.5 w-full bg-gradient-to-r', gradient)} />

      <div className="px-3 py-2.5">
        {/* Header row */}
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-center gap-1.5 min-w-0">
            {PROGRESS_ICON[data.progress]}
            <span className="text-white font-semibold text-sm truncate leading-tight">
              {data.name}
            </span>
          </div>
          <div className="flex items-center gap-1 flex-shrink-0 opacity-0 group-hover:opacity-100 transition-opacity">
            <button
              onClick={handleEdit}
              className="p-1 rounded hover:bg-gray-700 text-gray-400 hover:text-white transition-colors"
              title="Edit skill"
            >
              <Pencil size={11} />
            </button>
            <button
              onClick={handleDelete}
              className="p-1 rounded hover:bg-gray-700 text-gray-400 hover:text-red-400 transition-colors"
              title="Delete skill"
            >
              <Trash2 size={11} />
            </button>
          </div>
        </div>

        {/* Difficulty badge */}
        <div className="mt-1.5 flex items-center justify-between">
          <span
            className={clsx(
              'text-[10px] font-medium px-1.5 py-0.5 rounded-full capitalize',
              DIFFICULTY_BADGE[data.difficulty]
            )}
          >
            {data.difficulty}
          </span>
          <span className="text-gray-400 text-[10px]">{data.estimatedHours}h</span>
        </div>

        {/* Description (truncated) */}
        {data.description && (
          <p className="text-gray-400 text-[10px] mt-1.5 line-clamp-2 leading-tight">
            {data.description}
          </p>
        )}

        {/* Tags */}
        {data.tags.length > 0 && (
          <div className="flex flex-wrap gap-1 mt-1.5">
            {data.tags.slice(0, 2).map((tag) => (
              <span
                key={tag}
                className="text-[9px] bg-gray-800 text-gray-400 px-1.5 py-0.5 rounded-full"
              >
                #{tag}
              </span>
            ))}
            {data.tags.length > 2 && (
              <span className="text-[9px] text-gray-500">+{data.tags.length - 2}</span>
            )}
          </div>
        )}
      </div>

      {/* Action buttons (always visible at bottom on hover) */}
      <div className="px-3 pb-2 flex gap-1.5 group">
        <button
          onClick={handleEdit}
          className="flex-1 text-[10px] py-1 rounded bg-gray-800 hover:bg-gray-700 text-gray-300 hover:text-white transition-colors flex items-center justify-center gap-1"
        >
          <Pencil size={9} />
          Edit
        </button>
        <button
          onClick={handleDelete}
          className="flex-1 text-[10px] py-1 rounded bg-gray-800 hover:bg-red-900/50 text-gray-300 hover:text-red-400 transition-colors flex items-center justify-center gap-1"
        >
          <Trash2 size={9} />
          Delete
        </button>
      </div>

      <Handle
        type="target"
        position={Position.Left}
        className="!bg-cyan-500 !border-2 !border-gray-900 !w-3 !h-3"
      />
      <Handle
        type="source"
        position={Position.Right}
        className="!bg-cyan-500 !border-2 !border-gray-900 !w-3 !h-3"
      />
    </div>
  );
}

export default memo(SkillNodeComponent);

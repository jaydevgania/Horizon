'use client';

import { useMemo } from 'react';
import { useSynapseStore } from '../../store/synapseStore';
import {
  computeLearningPath,
  generateAISuggestions,
  getNextRecommendedSkill,
  arePrerequisitesMet,
  PROGRESS_LABELS,
} from '../../lib/graph';
import {
  CheckCircle,
  Clock,
  Circle,
  ArrowRight,
  Lightbulb,
  AlertTriangle,
  Zap,
  Heart,
  Route,
} from 'lucide-react';
import clsx from 'clsx';
import { AISuggestion, ProgressState } from '../../types';

const SUGGESTION_ICONS: Record<AISuggestion['type'], React.ReactNode> = {
  next_skill: <Zap size={14} className="text-cyan-400" />,
  missing_dependency: <AlertTriangle size={14} className="text-amber-400" />,
  optimization: <Lightbulb size={14} className="text-purple-400" />,
  encouragement: <Heart size={14} className="text-pink-400" />,
};

const SUGGESTION_PRIORITY_BORDER: Record<AISuggestion['priority'], string> = {
  high: 'border-cyan-500/40',
  medium: 'border-amber-500/40',
  low: 'border-gray-700',
};

const PROGRESS_INDICATOR: Record<ProgressState, React.ReactNode> = {
  not_started: <Circle size={16} className="text-gray-500 flex-shrink-0" />,
  in_progress: <Clock size={16} className="text-amber-400 flex-shrink-0 animate-pulse" />,
  completed: <CheckCircle size={16} className="text-emerald-400 flex-shrink-0" />,
};

export default function LearningPathView() {
  const { nodes, edges, openSidebar, updateProgress } = useSynapseStore();

  const path = useMemo(() => computeLearningPath(nodes, edges), [nodes, edges]);
  const suggestions = useMemo(() => generateAISuggestions(nodes, edges), [nodes, edges]);
  const nextSkill = useMemo(() => getNextRecommendedSkill(nodes, edges), [nodes, edges]);

  if (nodes.length === 0) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center bg-gray-950 gap-4">
        <div className="text-center">
          <Route size={48} className="text-gray-700 mx-auto mb-3" />
          <h2 className="text-gray-400 text-xl font-semibold">No learning path yet</h2>
          <p className="text-gray-600 text-sm mt-1">
            Add skills and define dependencies to see your optimized path.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex-1 flex flex-col md:flex-row overflow-hidden bg-gray-950">
      {/* Learning Path Column */}
      <div className="flex-1 overflow-y-auto p-6">
        <h2 className="text-white text-xl font-bold mb-2 flex items-center gap-2">
          <Route size={20} className="text-cyan-400" />
          Optimized Learning Path
        </h2>
        <p className="text-gray-500 text-sm mb-6">
          Skills ordered by dependency — complete prerequisites first.
          {path.totalHours > 0 && (
            <span className="text-gray-400">
              {' '}Total: <strong className="text-white">{path.totalHours}h</strong>
            </span>
          )}
        </p>

        <div className="space-y-2">
          {path.nodeIds.map((id, index) => {
            const node = nodes.find((n) => n.id === id);
            if (!node) return null;
            const prereqMet = arePrerequisitesMet(id, nodes, edges);
            const isNext = nextSkill?.id === id;

            return (
              <div key={id} className="flex items-start gap-3">
                {/* Step number + connector */}
                <div className="flex flex-col items-center flex-shrink-0 mt-1">
                  <div
                    className={clsx(
                      'w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold border-2',
                      node.progress === 'completed'
                        ? 'bg-emerald-500/20 border-emerald-500 text-emerald-400'
                        : node.progress === 'in_progress'
                        ? 'bg-amber-500/20 border-amber-500 text-amber-400'
                        : prereqMet
                        ? 'bg-cyan-500/20 border-cyan-500/50 text-cyan-400'
                        : 'bg-gray-800 border-gray-700 text-gray-600'
                    )}
                  >
                    {node.progress === 'completed' ? (
                      <CheckCircle size={14} />
                    ) : (
                      index + 1
                    )}
                  </div>
                  {index < path.nodeIds.length - 1 && (
                    <div className="w-px h-4 bg-gray-800 my-0.5" />
                  )}
                </div>

                {/* Node card */}
                <div
                  className={clsx(
                    'flex-1 rounded-xl p-3 border transition-all cursor-pointer',
                    node.progress === 'completed'
                      ? 'bg-emerald-900/10 border-emerald-500/20 opacity-70'
                      : node.progress === 'in_progress'
                      ? 'bg-amber-900/10 border-amber-500/30'
                      : isNext
                      ? 'bg-cyan-900/10 border-cyan-500/30 shadow-sm shadow-cyan-900/20'
                      : prereqMet
                      ? 'bg-gray-900 border-gray-800 hover:border-gray-700'
                      : 'bg-gray-900/50 border-gray-800/50 opacity-60'
                  )}
                  onClick={() => openSidebar('view', id)}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-start gap-2 min-w-0">
                      {PROGRESS_INDICATOR[node.progress]}
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <p className="text-white text-sm font-medium">{node.name}</p>
                          {isNext && (
                            <span className="text-[10px] bg-cyan-500/20 text-cyan-400 px-1.5 py-0.5 rounded-full font-medium">
                              ← Next
                            </span>
                          )}
                          {!prereqMet && node.progress === 'not_started' && (
                            <span className="text-[10px] bg-gray-800 text-gray-500 px-1.5 py-0.5 rounded-full">
                              Locked
                            </span>
                          )}
                        </div>
                        {node.description && (
                          <p className="text-gray-500 text-xs mt-0.5 line-clamp-1">{node.description}</p>
                        )}
                      </div>
                    </div>

                    {/* Quick progress toggle */}
                    <div className="flex-shrink-0">
                      {node.progress !== 'completed' && prereqMet && (
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            updateProgress(
                              id,
                              node.progress === 'not_started' ? 'in_progress' : 'completed'
                            );
                          }}
                          className={clsx(
                            'text-[10px] px-2 py-1 rounded-lg font-medium transition-colors',
                            node.progress === 'not_started'
                              ? 'bg-gray-800 hover:bg-amber-900/50 text-gray-400 hover:text-amber-400'
                              : 'bg-amber-900/50 hover:bg-emerald-900/50 text-amber-400 hover:text-emerald-400'
                          )}
                        >
                          {node.progress === 'not_started' ? 'Start' : 'Complete'}
                        </button>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center gap-3 mt-1.5 text-[10px] text-gray-600">
                    <span className="capitalize">{node.difficulty}</span>
                    <span>{node.estimatedHours}h</span>
                    <span className="capitalize">{node.category}</span>
                    {node.resources.length > 0 && (
                      <span>{node.resources.length} resource{node.resources.length !== 1 ? 's' : ''}</span>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* AI Suggestions Panel */}
      <div className="w-full md:w-72 border-t md:border-t-0 md:border-l border-gray-800 overflow-y-auto bg-gray-900 flex-shrink-0">
        <div className="p-4 border-b border-gray-800">
          <h3 className="text-white text-sm font-semibold flex items-center gap-2">
            <Lightbulb size={15} className="text-purple-400" />
            AI Suggestions
          </h3>
          <p className="text-gray-600 text-xs mt-0.5">
            Real-time learning recommendations
          </p>
        </div>

        <div className="p-4 space-y-3">
          {suggestions.length === 0 ? (
            <p className="text-gray-600 text-xs text-center py-4">
              No suggestions at this time. Keep learning!
            </p>
          ) : (
            suggestions.map((s) => (
              <div
                key={s.id}
                className={clsx(
                  'rounded-xl p-3 bg-gray-800/50 border transition-all',
                  SUGGESTION_PRIORITY_BORDER[s.priority]
                )}
              >
                <div className="flex items-start gap-2">
                  {SUGGESTION_ICONS[s.type]}
                  <div className="min-w-0">
                    <p className="text-white text-xs font-medium leading-tight">{s.title}</p>
                    <p className="text-gray-400 text-[10px] mt-1 leading-relaxed">{s.message}</p>
                  </div>
                </div>
                {s.relatedSkillId && (
                  <button
                    onClick={() => openSidebar('view', s.relatedSkillId!)}
                    className="mt-2 text-[10px] text-cyan-400 hover:text-cyan-300 flex items-center gap-1 transition-colors"
                  >
                    View skill <ArrowRight size={10} />
                  </button>
                )}
              </div>
            ))
          )}
        </div>

        {/* Summary stats at bottom */}
        <div className="p-4 border-t border-gray-800 mt-auto">
          <div className="grid grid-cols-2 gap-2 text-center">
            <div className="bg-gray-800 rounded-lg p-2">
              <p className="text-emerald-400 text-lg font-bold">{path.completedCount}</p>
              <p className="text-gray-600 text-[10px]">Completed</p>
            </div>
            <div className="bg-gray-800 rounded-lg p-2">
              <p className="text-gray-300 text-lg font-bold">{path.totalCount - path.completedCount}</p>
              <p className="text-gray-600 text-[10px]">Remaining</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

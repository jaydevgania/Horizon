'use client';

import { useMemo } from 'react';
import { useSynapseStore } from '../../store/synapseStore';
import { computeStats, computeLearningPath } from '../../lib/graph';
import { CheckCircle, Clock, Circle, TrendingUp, BookOpen, Link2, Layers } from 'lucide-react';
import clsx from 'clsx';
import { ProgressState } from '../../types';

const CATEGORY_COLORS: Record<string, string> = {
  programming: 'bg-blue-500',
  mathematics: 'bg-purple-500',
  science: 'bg-green-500',
  design: 'bg-pink-500',
  language: 'bg-yellow-500',
  business: 'bg-orange-500',
  other: 'bg-gray-500',
};

const PROGRESS_BG: Record<ProgressState, string> = {
  not_started: 'bg-gray-700',
  in_progress: 'bg-amber-500',
  completed: 'bg-emerald-500',
};

export default function Dashboard() {
  const { nodes, edges, openSidebar } = useSynapseStore();
  const stats = useMemo(() => computeStats(nodes, edges), [nodes, edges]);
  const path = useMemo(() => computeLearningPath(nodes, edges), [nodes, edges]);

  const categoryBreakdown = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const node of nodes) {
      counts[node.category] = (counts[node.category] ?? 0) + 1;
    }
    return Object.entries(counts).sort((a, b) => b[1] - a[1]);
  }, [nodes]);

  const recentCompleted = useMemo(() => {
    return [...nodes]
      .filter((n) => n.progress === 'completed' && n.completedAt)
      .sort((a, b) => (b.completedAt ?? 0) - (a.completedAt ?? 0))
      .slice(0, 5);
  }, [nodes]);

  const inProgress = nodes.filter((n) => n.progress === 'in_progress');

  if (nodes.length === 0) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center bg-gray-950 gap-4">
        <div className="text-center">
          <Layers size={48} className="text-gray-700 mx-auto mb-3" />
          <h2 className="text-gray-400 text-xl font-semibold">No skills yet</h2>
          <p className="text-gray-600 text-sm mt-1">
            Start building your learning graph to see your progress here.
          </p>
        </div>
        <button
          onClick={() => openSidebar('add')}
          className="px-4 py-2 bg-cyan-600 hover:bg-cyan-500 text-white rounded-lg text-sm font-medium transition-colors"
        >
          Add your first skill
        </button>
      </div>
    );
  }

  return (
    <div className="flex-1 overflow-y-auto bg-gray-950 p-6">
      <h2 className="text-white text-xl font-bold mb-6 flex items-center gap-2">
        <TrendingUp size={20} className="text-cyan-400" />
        Learning Dashboard
      </h2>

      {/* Stats grid */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
        <StatCard
          icon={<CheckCircle size={18} className="text-emerald-400" />}
          label="Completed"
          value={stats.completed}
          sub={`of ${stats.total} skills`}
          color="emerald"
        />
        <StatCard
          icon={<Clock size={18} className="text-amber-400" />}
          label="In Progress"
          value={stats.inProgress}
          sub={`${stats.notStarted} not started`}
          color="amber"
        />
        <StatCard
          icon={<BookOpen size={18} className="text-blue-400" />}
          label="Hours Learned"
          value={`${stats.completedHours}h`}
          sub={`of ${stats.totalHours}h total`}
          color="blue"
        />
        <StatCard
          icon={<Link2 size={18} className="text-cyan-400" />}
          label="Connections"
          value={stats.connectionCount}
          sub="dependency links"
          color="cyan"
        />
      </div>

      {/* Progress bar */}
      <div className="mb-8">
        <div className="flex items-center justify-between mb-2">
          <span className="text-gray-300 text-sm font-medium">Overall Completion</span>
          <span className="text-white font-bold text-lg">{stats.completionPct}%</span>
        </div>
        <div className="h-3 bg-gray-800 rounded-full overflow-hidden">
          <div
            className="h-full bg-gradient-to-r from-cyan-600 to-emerald-500 rounded-full transition-all duration-700"
            style={{ width: `${stats.completionPct}%` }}
          />
        </div>
        <div className="flex gap-4 mt-2 text-xs text-gray-500">
          <span className="flex items-center gap-1">
            <span className="w-2 h-2 rounded-full bg-emerald-500 inline-block" />
            Completed ({stats.completed})
          </span>
          <span className="flex items-center gap-1">
            <span className="w-2 h-2 rounded-full bg-amber-500 inline-block" />
            In Progress ({stats.inProgress})
          </span>
          <span className="flex items-center gap-1">
            <span className="w-2 h-2 rounded-full bg-gray-600 inline-block" />
            Not Started ({stats.notStarted})
          </span>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Currently In Progress */}
        {inProgress.length > 0 && (
          <div className="bg-gray-900 rounded-xl p-4 border border-gray-800">
            <h3 className="text-white text-sm font-semibold mb-3 flex items-center gap-2">
              <Clock size={14} className="text-amber-400" />
              Currently Learning
            </h3>
            <div className="space-y-2">
              {inProgress.map((node) => (
                <div
                  key={node.id}
                  className="flex items-center gap-2 p-2 rounded-lg bg-gray-800 hover:bg-gray-750 cursor-pointer"
                  onClick={() => openSidebar('view', node.id)}
                >
                  <div className="w-2 h-2 rounded-full bg-amber-400 flex-shrink-0 animate-pulse" />
                  <div className="min-w-0 flex-1">
                    <p className="text-white text-xs font-medium truncate">{node.name}</p>
                    <p className="text-gray-500 text-[10px] capitalize">{node.difficulty} · {node.estimatedHours}h</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Category breakdown */}
        {categoryBreakdown.length > 0 && (
          <div className="bg-gray-900 rounded-xl p-4 border border-gray-800">
            <h3 className="text-white text-sm font-semibold mb-3 flex items-center gap-2">
              <Layers size={14} className="text-blue-400" />
              By Category
            </h3>
            <div className="space-y-2">
              {categoryBreakdown.map(([cat, count]) => {
                const pct = Math.round((count / stats.total) * 100);
                return (
                  <div key={cat}>
                    <div className="flex items-center justify-between mb-0.5">
                      <span className="text-gray-300 text-xs capitalize">{cat}</span>
                      <span className="text-gray-500 text-xs">{count} skill{count !== 1 ? 's' : ''}</span>
                    </div>
                    <div className="h-1.5 bg-gray-800 rounded-full overflow-hidden">
                      <div
                        className={clsx('h-full rounded-full transition-all', CATEGORY_COLORS[cat] ?? 'bg-gray-500')}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Recently completed */}
        {recentCompleted.length > 0 && (
          <div className="bg-gray-900 rounded-xl p-4 border border-gray-800">
            <h3 className="text-white text-sm font-semibold mb-3 flex items-center gap-2">
              <CheckCircle size={14} className="text-emerald-400" />
              Recently Completed
            </h3>
            <div className="space-y-2">
              {recentCompleted.map((node) => (
                <div
                  key={node.id}
                  className="flex items-center gap-2 cursor-pointer"
                  onClick={() => openSidebar('view', node.id)}
                >
                  <CheckCircle size={12} className="text-emerald-400 flex-shrink-0" />
                  <div className="min-w-0 flex-1">
                    <p className="text-white text-xs font-medium truncate">{node.name}</p>
                  </div>
                  <span className="text-gray-600 text-[10px] flex-shrink-0">
                    {node.completedAt
                      ? new Date(node.completedAt).toLocaleDateString()
                      : ''}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* All skills list */}
        <div className="bg-gray-900 rounded-xl p-4 border border-gray-800">
          <h3 className="text-white text-sm font-semibold mb-3 flex items-center gap-2">
            <Circle size={14} className="text-gray-400" />
            All Skills
          </h3>
          <div className="space-y-1.5 max-h-48 overflow-y-auto">
            {path.nodeIds.map((id) => {
              const node = nodes.find((n) => n.id === id);
              if (!node) return null;
              return (
                <div
                  key={node.id}
                  className="flex items-center gap-2 cursor-pointer group"
                  onClick={() => openSidebar('view', node.id)}
                >
                  <div
                    className={clsx(
                      'w-2 h-2 rounded-full flex-shrink-0',
                      PROGRESS_BG[node.progress]
                    )}
                  />
                  <span className="text-gray-300 group-hover:text-white text-xs truncate transition-colors">
                    {node.name}
                  </span>
                  <span className="ml-auto text-gray-600 text-[10px] capitalize flex-shrink-0">
                    {node.difficulty}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}

function StatCard({
  icon,
  label,
  value,
  sub,
  color,
}: {
  icon: React.ReactNode;
  label: string;
  value: string | number;
  sub: string;
  color: string;
}) {
  return (
    <div className="bg-gray-900 rounded-xl p-4 border border-gray-800">
      <div className="flex items-center gap-2 mb-2">
        {icon}
        <span className="text-gray-400 text-xs">{label}</span>
      </div>
      <p className="text-white text-2xl font-bold">{value}</p>
      <p className="text-gray-600 text-xs mt-0.5">{sub}</p>
    </div>
  );
}

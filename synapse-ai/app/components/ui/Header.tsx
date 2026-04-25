'use client';

import { useSynapseStore } from '../../store/synapseStore';
import { GitBranch, LayoutDashboard, Route, Play, Trash2, Brain } from 'lucide-react';
import clsx from 'clsx';
import { computeStats } from '../../lib/graph';
import { useMemo } from 'react';

export default function Header() {
  const { activeTab, setActiveTab, nodes, edges, loadDemo, resetGraph } = useSynapseStore();
  const stats = useMemo(() => computeStats(nodes, edges), [nodes, edges]);

  const tabs = [
    { id: 'graph' as const, label: 'Graph', icon: <GitBranch size={14} /> },
    { id: 'dashboard' as const, label: 'Dashboard', icon: <LayoutDashboard size={14} /> },
    { id: 'path' as const, label: 'Learning Path', icon: <Route size={14} /> },
  ];

  return (
    <header className="bg-gray-900 border-b border-gray-800 flex items-center px-4 h-14 gap-4 flex-shrink-0">
      {/* Logo */}
      <div className="flex items-center gap-2 flex-shrink-0">
        <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-cyan-500 to-purple-600 flex items-center justify-center">
          <Brain size={14} className="text-white" />
        </div>
        <span className="text-white font-bold text-sm tracking-tight">
          Synapse <span className="text-cyan-400">AI</span>
        </span>
      </div>

      {/* Tabs */}
      <nav className="flex items-center gap-1 flex-1">
        {tabs.map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={clsx(
              'flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-all',
              activeTab === tab.id
                ? 'bg-gray-800 text-white'
                : 'text-gray-500 hover:text-gray-300 hover:bg-gray-800/50'
            )}
          >
            {tab.icon}
            {tab.label}
          </button>
        ))}
      </nav>

      {/* Stats pill */}
      {nodes.length > 0 && (
        <div className="hidden sm:flex items-center gap-2 text-xs text-gray-500 bg-gray-800 rounded-lg px-3 py-1.5 flex-shrink-0">
          <span className="text-emerald-400 font-medium">{stats.completed}</span>
          <span>/</span>
          <span className="text-white font-medium">{stats.total}</span>
          <span>skills</span>
          <span className="mx-1 text-gray-700">|</span>
          <span className="text-cyan-400 font-medium">{stats.completionPct}%</span>
        </div>
      )}

      {/* Actions */}
      <div className="flex items-center gap-2 flex-shrink-0">
        {nodes.length === 0 ? (
          <button
            onClick={loadDemo}
            className="flex items-center gap-1.5 px-3 py-1.5 bg-purple-600 hover:bg-purple-500 text-white rounded-lg text-xs font-medium transition-colors"
          >
            <Play size={12} />
            Load Demo
          </button>
        ) : (
          <button
            onClick={() => {
              if (confirm('Reset the entire graph? This cannot be undone.')) {
                resetGraph();
              }
            }}
            className="flex items-center gap-1.5 px-3 py-1.5 border border-gray-700 hover:border-red-700 text-gray-500 hover:text-red-400 rounded-lg text-xs font-medium transition-colors"
          >
            <Trash2 size={12} />
            Reset
          </button>
        )}
      </div>
    </header>
  );
}

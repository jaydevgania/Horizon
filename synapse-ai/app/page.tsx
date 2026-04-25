'use client';

import dynamic from 'next/dynamic';
import Header from './components/ui/Header';
import SkillSidebar from './components/sidebar/SkillSidebar';
import Dashboard from './components/dashboard/Dashboard';
import LearningPath from './components/dashboard/LearningPath';
import { useSynapseStore } from './store/synapseStore';

// React Flow requires client-side rendering
const GraphCanvas = dynamic(() => import('./components/graph/GraphCanvas'), {
  ssr: false,
  loading: () => (
    <div className="flex-1 flex items-center justify-center bg-gray-950">
      <div className="flex flex-col items-center gap-3">
        <div className="w-8 h-8 border-2 border-cyan-500 border-t-transparent rounded-full animate-spin" />
        <p className="text-gray-500 text-sm">Loading graph engine…</p>
      </div>
    </div>
  ),
});

export default function Home() {
  const { activeTab, sidebarOpen } = useSynapseStore();

  return (
    <div className="flex flex-col h-screen overflow-hidden bg-gray-950">
      <Header />
      <div className="flex flex-1 min-h-0 overflow-hidden">
        {/* Main content area */}
        <div className="flex-1 flex min-w-0 min-h-0 overflow-hidden">
          {activeTab === 'graph' && <GraphCanvas />}
          {activeTab === 'dashboard' && <Dashboard />}
          {activeTab === 'path' && <LearningPath />}
        </div>

        {/* Sidebar */}
        {sidebarOpen && <SkillSidebar />}
      </div>
    </div>
  );
}

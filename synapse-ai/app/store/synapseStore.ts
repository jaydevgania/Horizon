'use client';

import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { v4 as uuidv4 } from 'uuid';
import {
  SkillNode,
  SkillEdge,
  ProgressState,
  SkillCategory,
  DifficultyLevel,
  Resource,
} from '../types';
import { wouldCreateCycle } from '../lib/graph';

interface SynapseStore {
  nodes: SkillNode[];
  edges: SkillEdge[];
  selectedNodeId: string | null;
  sidebarOpen: boolean;
  sidebarMode: 'add' | 'edit' | 'view';
  activeTab: 'graph' | 'dashboard' | 'path';

  // Node operations
  addNode: (data: Omit<SkillNode, 'id' | 'createdAt'>) => string;
  updateNode: (id: string, data: Partial<SkillNode>) => void;
  deleteNode: (id: string) => void;
  updateProgress: (id: string, progress: ProgressState) => void;

  // Edge operations
  addEdge: (source: string, target: string, label?: string) => boolean;
  deleteEdge: (id: string) => void;

  // UI state
  selectNode: (id: string | null) => void;
  openSidebar: (mode: 'add' | 'edit' | 'view', nodeId?: string) => void;
  closeSidebar: () => void;
  setActiveTab: (tab: 'graph' | 'dashboard' | 'path') => void;

  // Utility
  resetGraph: () => void;
  loadDemo: () => void;
}

const DEMO_NODES: SkillNode[] = [
  {
    id: 'n1',
    name: 'HTML & CSS',
    description: 'Fundamentals of web structure and styling',
    category: 'programming',
    difficulty: 'beginner',
    progress: 'completed',
    estimatedHours: 20,
    resources: [
      { id: 'r1', title: 'MDN Web Docs', url: 'https://developer.mozilla.org', type: 'article' },
    ],
    tags: ['web', 'frontend'],
    createdAt: Date.now() - 86400000 * 10,
    completedAt: Date.now() - 86400000 * 5,
    notes: 'Covered flexbox, grid, and responsive design.',
  },
  {
    id: 'n2',
    name: 'JavaScript Basics',
    description: 'Core JS: variables, functions, DOM manipulation',
    category: 'programming',
    difficulty: 'beginner',
    progress: 'completed',
    estimatedHours: 30,
    resources: [
      { id: 'r2', title: 'javascript.info', url: 'https://javascript.info', type: 'article' },
    ],
    tags: ['web', 'frontend', 'javascript'],
    createdAt: Date.now() - 86400000 * 9,
    completedAt: Date.now() - 86400000 * 3,
    notes: '',
  },
  {
    id: 'n3',
    name: 'TypeScript',
    description: 'Typed superset of JavaScript for scalable apps',
    category: 'programming',
    difficulty: 'intermediate',
    progress: 'in_progress',
    estimatedHours: 25,
    resources: [
      { id: 'r3', title: 'TypeScript Handbook', url: 'https://www.typescriptlang.org/docs/', type: 'article' },
    ],
    tags: ['typescript', 'frontend'],
    createdAt: Date.now() - 86400000 * 5,
    notes: 'Working through generics chapter.',
  },
  {
    id: 'n4',
    name: 'React',
    description: 'Component-based UI library',
    category: 'programming',
    difficulty: 'intermediate',
    progress: 'not_started',
    estimatedHours: 40,
    resources: [
      { id: 'r4', title: 'React Docs', url: 'https://react.dev', type: 'article' },
    ],
    tags: ['react', 'frontend'],
    createdAt: Date.now() - 86400000 * 4,
    notes: '',
  },
  {
    id: 'n5',
    name: 'Node.js',
    description: 'Server-side JavaScript runtime',
    category: 'programming',
    difficulty: 'intermediate',
    progress: 'not_started',
    estimatedHours: 30,
    resources: [],
    tags: ['backend', 'nodejs'],
    createdAt: Date.now() - 86400000 * 3,
    notes: '',
  },
  {
    id: 'n6',
    name: 'Data Structures & Algorithms',
    description: 'Arrays, trees, graphs, sorting, searching',
    category: 'mathematics',
    difficulty: 'advanced',
    progress: 'not_started',
    estimatedHours: 60,
    resources: [
      { id: 'r5', title: 'LeetCode', url: 'https://leetcode.com', type: 'course' },
    ],
    tags: ['algorithms', 'cs-fundamentals'],
    createdAt: Date.now() - 86400000 * 2,
    notes: '',
  },
  {
    id: 'n7',
    name: 'Next.js',
    description: 'Full-stack React framework with SSR and routing',
    category: 'programming',
    difficulty: 'intermediate',
    progress: 'not_started',
    estimatedHours: 35,
    resources: [
      { id: 'r6', title: 'Next.js Docs', url: 'https://nextjs.org/docs', type: 'article' },
    ],
    tags: ['nextjs', 'fullstack'],
    createdAt: Date.now() - 86400000 * 1,
    notes: '',
  },
];

const DEMO_EDGES: SkillEdge[] = [
  { id: 'e1', source: 'n1', target: 'n2' },
  { id: 'e2', source: 'n2', target: 'n3' },
  { id: 'e3', source: 'n3', target: 'n4' },
  { id: 'e4', source: 'n2', target: 'n5' },
  { id: 'e5', source: 'n2', target: 'n6' },
  { id: 'e6', source: 'n4', target: 'n7' },
  { id: 'e7', source: 'n5', target: 'n7' },
];

export const useSynapseStore = create<SynapseStore>()(
  persist(
    (set, get) => ({
      nodes: [],
      edges: [],
      selectedNodeId: null,
      sidebarOpen: false,
      sidebarMode: 'add',
      activeTab: 'graph',

      addNode: (data) => {
        const id = uuidv4();
        set((state) => ({
          nodes: [
            ...state.nodes,
            { ...data, id, createdAt: Date.now() },
          ],
        }));
        return id;
      },

      updateNode: (id, data) => {
        set((state) => ({
          nodes: state.nodes.map((n) => (n.id === id ? { ...n, ...data } : n)),
        }));
      },

      deleteNode: (id) => {
        set((state) => ({
          nodes: state.nodes.filter((n) => n.id !== id),
          edges: state.edges.filter((e) => e.source !== id && e.target !== id),
          selectedNodeId: state.selectedNodeId === id ? null : state.selectedNodeId,
          sidebarOpen: state.selectedNodeId === id ? false : state.sidebarOpen,
        }));
      },

      updateProgress: (id, progress) => {
        set((state) => ({
          nodes: state.nodes.map((n) =>
            n.id === id
              ? {
                  ...n,
                  progress,
                  completedAt: progress === 'completed' ? Date.now() : undefined,
                }
              : n
          ),
        }));
      },

      addEdge: (source, target, label) => {
        const { edges } = get();
        if (source === target) return false;
        const exists = edges.some(
          (e) => e.source === source && e.target === target
        );
        if (exists) return false;
        if (wouldCreateCycle(source, target, edges)) return false;
        set((state) => ({
          edges: [
            ...state.edges,
            { id: uuidv4(), source, target, label },
          ],
        }));
        return true;
      },

      deleteEdge: (id) => {
        set((state) => ({
          edges: state.edges.filter((e) => e.id !== id),
        }));
      },

      selectNode: (id) => {
        set({ selectedNodeId: id });
      },

      openSidebar: (mode, nodeId) => {
        set({
          sidebarOpen: true,
          sidebarMode: mode,
          selectedNodeId: nodeId ?? null,
        });
      },

      closeSidebar: () => {
        set({ sidebarOpen: false, selectedNodeId: null });
      },

      setActiveTab: (tab) => {
        set({ activeTab: tab });
      },

      resetGraph: () => {
        set({ nodes: [], edges: [], selectedNodeId: null, sidebarOpen: false });
      },

      loadDemo: () => {
        set({ nodes: DEMO_NODES, edges: DEMO_EDGES, selectedNodeId: null, sidebarOpen: false });
      },
    }),
    {
      name: 'synapse-ai-storage',
    }
  )
);

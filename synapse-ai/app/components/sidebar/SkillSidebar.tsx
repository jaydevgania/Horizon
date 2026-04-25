'use client';

import { useState, useEffect } from 'react';
import { useSynapseStore } from '../../store/synapseStore';
import {
  SkillNode,
  ProgressState,
  SkillCategory,
  DifficultyLevel,
  Resource,
} from '../../types';
import { PROGRESS_LABELS } from '../../lib/graph';
import { v4 as uuidv4 } from 'uuid';
import {
  X,
  Plus,
  Trash2,
  CheckCircle,
  Clock,
  Circle,
  ExternalLink,
  BookOpen,
  Tag,
} from 'lucide-react';
import clsx from 'clsx';

const CATEGORIES: SkillCategory[] = [
  'programming', 'mathematics', 'science', 'design', 'language', 'business', 'other',
];
const DIFFICULTIES: DifficultyLevel[] = ['beginner', 'intermediate', 'advanced', 'expert'];
const RESOURCE_TYPES = ['article', 'video', 'course', 'book', 'other'] as const;

const PROGRESS_ICONS: Record<ProgressState, React.ReactNode> = {
  not_started: <Circle size={14} className="text-gray-400" />,
  in_progress: <Clock size={14} className="text-amber-400" />,
  completed: <CheckCircle size={14} className="text-emerald-400" />,
};

const PROGRESS_STYLES: Record<ProgressState, string> = {
  not_started: 'border-gray-600 text-gray-300',
  in_progress: 'border-amber-500/70 text-amber-300 bg-amber-500/10',
  completed: 'border-emerald-500/70 text-emerald-300 bg-emerald-500/10',
};

interface FormState {
  name: string;
  description: string;
  category: SkillCategory;
  difficulty: DifficultyLevel;
  progress: ProgressState;
  estimatedHours: number;
  tags: string;
  notes: string;
  resources: Resource[];
}

const DEFAULT_FORM: FormState = {
  name: '',
  description: '',
  category: 'programming',
  difficulty: 'beginner',
  progress: 'not_started',
  estimatedHours: 10,
  tags: '',
  notes: '',
  resources: [],
};

function nodeToForm(node: SkillNode): FormState {
  return {
    name: node.name,
    description: node.description,
    category: node.category,
    difficulty: node.difficulty,
    progress: node.progress,
    estimatedHours: node.estimatedHours,
    tags: node.tags.join(', '),
    notes: node.notes,
    resources: [...node.resources],
  };
}

export default function SkillSidebar() {
  const {
    sidebarOpen,
    sidebarMode,
    selectedNodeId,
    nodes,
    closeSidebar,
    addNode,
    updateNode,
    updateProgress,
    openSidebar,
    edges,
  } = useSynapseStore();

  const selectedNode = nodes.find((n) => n.id === selectedNodeId) ?? null;

  const [form, setForm] = useState<FormState>(DEFAULT_FORM);
  const [errors, setErrors] = useState<Partial<Record<keyof FormState, string>>>({});
  const [newResource, setNewResource] = useState<Omit<Resource, 'id'>>({
    title: '',
    url: '',
    type: 'article',
  });

  // Reset form when sidebar opens
  useEffect(() => {
    if (sidebarOpen) {
      if ((sidebarMode === 'edit' || sidebarMode === 'view') && selectedNode) {
        setForm(nodeToForm(selectedNode));
      } else {
        setForm(DEFAULT_FORM);
      }
      setErrors({});
    }
  }, [sidebarOpen, sidebarMode, selectedNode]);

  const validate = (): boolean => {
    const errs: Partial<Record<keyof FormState, string>> = {};
    if (!form.name.trim()) errs.name = 'Name is required';
    if (form.estimatedHours <= 0) errs.estimatedHours = 'Must be > 0';
    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) return;

    const payload: Omit<SkillNode, 'id' | 'createdAt'> = {
      name: form.name.trim(),
      description: form.description.trim(),
      category: form.category,
      difficulty: form.difficulty,
      progress: form.progress,
      estimatedHours: form.estimatedHours,
      tags: form.tags
        .split(',')
        .map((t) => t.trim())
        .filter(Boolean),
      notes: form.notes.trim(),
      resources: form.resources,
    };

    if (sidebarMode === 'add') {
      addNode(payload);
    } else if (sidebarMode === 'edit' && selectedNodeId) {
      updateNode(selectedNodeId, payload);
      if (payload.progress !== selectedNode?.progress) {
        updateProgress(selectedNodeId, payload.progress);
      }
    }
    closeSidebar();
  };

  const addResource = () => {
    if (!newResource.title.trim() || !newResource.url.trim()) return;
    setForm((f) => ({
      ...f,
      resources: [
        ...f.resources,
        { id: uuidv4(), ...newResource },
      ],
    }));
    setNewResource({ title: '', url: '', type: 'article' });
  };

  const removeResource = (id: string) => {
    setForm((f) => ({
      ...f,
      resources: f.resources.filter((r) => r.id !== id),
    }));
  };

  if (!sidebarOpen) return null;

  const isView = sidebarMode === 'view';
  const title =
    sidebarMode === 'add'
      ? 'Add New Skill'
      : sidebarMode === 'edit'
      ? 'Edit Skill'
      : selectedNode?.name ?? 'Skill Detail';

  // Dependencies info for view mode
  const deps = selectedNode
    ? edges
        .filter((e) => e.target === selectedNode.id)
        .map((e) => nodes.find((n) => n.id === e.source))
        .filter(Boolean)
    : [];
  const dependents = selectedNode
    ? edges
        .filter((e) => e.source === selectedNode.id)
        .map((e) => nodes.find((n) => n.id === e.target))
        .filter(Boolean)
    : [];

  return (
    <div className="h-full flex flex-col bg-gray-900 border-l border-gray-800 w-80 flex-shrink-0">
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-3 border-b border-gray-800">
        <h2 className="text-white font-semibold text-sm truncate">{title}</h2>
        <div className="flex items-center gap-2">
          {sidebarMode === 'view' && selectedNodeId && (
            <button
              onClick={() => openSidebar('edit', selectedNodeId)}
              className="text-xs text-cyan-400 hover:text-cyan-300 px-2 py-1 rounded hover:bg-gray-800 transition-colors"
            >
              Edit
            </button>
          )}
          <button
            onClick={closeSidebar}
            className="p-1 rounded hover:bg-gray-800 text-gray-400 hover:text-white transition-colors"
          >
            <X size={16} />
          </button>
        </div>
      </div>

      {/* View Mode */}
      {isView && selectedNode ? (
        <div className="flex-1 overflow-y-auto p-4 space-y-4">
          {/* Progress selector */}
          <div>
            <p className="text-gray-400 text-xs mb-2 uppercase tracking-wide font-medium">Progress</p>
            <div className="flex gap-2">
              {(['not_started', 'in_progress', 'completed'] as ProgressState[]).map((p) => (
                <button
                  key={p}
                  onClick={() => updateProgress(selectedNode.id, p)}
                  className={clsx(
                    'flex items-center gap-1.5 px-2 py-1 rounded-lg border text-xs font-medium transition-all',
                    selectedNode.progress === p
                      ? PROGRESS_STYLES[p]
                      : 'border-gray-700 text-gray-500 hover:border-gray-600'
                  )}
                >
                  {PROGRESS_ICONS[p]}
                  {PROGRESS_LABELS[p].split(' ')[0]}
                </button>
              ))}
            </div>
          </div>

          {/* Meta */}
          <div className="grid grid-cols-2 gap-3">
            <div className="bg-gray-800 rounded-lg p-2.5">
              <p className="text-gray-500 text-[10px] uppercase mb-0.5">Difficulty</p>
              <p className="text-white text-sm capitalize">{selectedNode.difficulty}</p>
            </div>
            <div className="bg-gray-800 rounded-lg p-2.5">
              <p className="text-gray-500 text-[10px] uppercase mb-0.5">Est. Hours</p>
              <p className="text-white text-sm">{selectedNode.estimatedHours}h</p>
            </div>
            <div className="bg-gray-800 rounded-lg p-2.5">
              <p className="text-gray-500 text-[10px] uppercase mb-0.5">Category</p>
              <p className="text-white text-sm capitalize">{selectedNode.category}</p>
            </div>
            <div className="bg-gray-800 rounded-lg p-2.5">
              <p className="text-gray-500 text-[10px] uppercase mb-0.5">Status</p>
              <p className="text-white text-sm flex items-center gap-1">
                {PROGRESS_ICONS[selectedNode.progress]}
                {PROGRESS_LABELS[selectedNode.progress]}
              </p>
            </div>
          </div>

          {/* Description */}
          {selectedNode.description && (
            <div>
              <p className="text-gray-400 text-xs mb-1 uppercase tracking-wide font-medium">Description</p>
              <p className="text-gray-300 text-sm">{selectedNode.description}</p>
            </div>
          )}

          {/* Notes */}
          {selectedNode.notes && (
            <div>
              <p className="text-gray-400 text-xs mb-1 uppercase tracking-wide font-medium">Notes</p>
              <p className="text-gray-300 text-sm">{selectedNode.notes}</p>
            </div>
          )}

          {/* Tags */}
          {selectedNode.tags.length > 0 && (
            <div>
              <p className="text-gray-400 text-xs mb-1.5 uppercase tracking-wide font-medium flex items-center gap-1">
                <Tag size={10} /> Tags
              </p>
              <div className="flex flex-wrap gap-1.5">
                {selectedNode.tags.map((tag) => (
                  <span key={tag} className="text-xs bg-gray-800 text-gray-300 px-2 py-0.5 rounded-full">
                    #{tag}
                  </span>
                ))}
              </div>
            </div>
          )}

          {/* Resources */}
          {selectedNode.resources.length > 0 && (
            <div>
              <p className="text-gray-400 text-xs mb-1.5 uppercase tracking-wide font-medium flex items-center gap-1">
                <BookOpen size={10} /> Resources
              </p>
              <ul className="space-y-1.5">
                {selectedNode.resources.map((r) => (
                  <li key={r.id}>
                    <a
                      href={r.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center gap-1.5 text-cyan-400 hover:text-cyan-300 text-xs group"
                    >
                      <ExternalLink size={10} className="flex-shrink-0" />
                      <span className="truncate">{r.title}</span>
                      <span className="text-gray-600 capitalize">({r.type})</span>
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {/* Dependencies */}
          {deps.length > 0 && (
            <div>
              <p className="text-gray-400 text-xs mb-1.5 uppercase tracking-wide font-medium">Prerequisites</p>
              <div className="flex flex-wrap gap-1.5">
                {deps.map((dep) => dep && (
                  <span
                    key={dep.id}
                    className={clsx(
                      'text-xs px-2 py-0.5 rounded-full',
                      dep.progress === 'completed'
                        ? 'bg-emerald-900/50 text-emerald-300'
                        : 'bg-gray-800 text-gray-400'
                    )}
                  >
                    {dep.name}
                  </span>
                ))}
              </div>
            </div>
          )}

          {/* Unlocks */}
          {dependents.length > 0 && (
            <div>
              <p className="text-gray-400 text-xs mb-1.5 uppercase tracking-wide font-medium">Unlocks</p>
              <div className="flex flex-wrap gap-1.5">
                {dependents.map((dep) => dep && (
                  <span key={dep.id} className="text-xs px-2 py-0.5 rounded-full bg-blue-900/50 text-blue-300">
                    {dep.name}
                  </span>
                ))}
              </div>
            </div>
          )}
        </div>
      ) : (
        /* Edit / Add Form */
        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto">
          <div className="p-4 space-y-4">
            {/* Name */}
            <div>
              <label className="text-gray-400 text-xs uppercase tracking-wide block mb-1">
                Skill Name *
              </label>
              <input
                type="text"
                value={form.name}
                onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                className={clsx(
                  'w-full bg-gray-800 text-white rounded-lg px-3 py-2 text-sm border outline-none focus:ring-2 focus:ring-cyan-500/50 transition-all',
                  errors.name ? 'border-red-500' : 'border-gray-700 focus:border-cyan-600'
                )}
                placeholder="e.g. React Fundamentals"
              />
              {errors.name && <p className="text-red-400 text-xs mt-1">{errors.name}</p>}
            </div>

            {/* Description */}
            <div>
              <label className="text-gray-400 text-xs uppercase tracking-wide block mb-1">
                Description
              </label>
              <textarea
                value={form.description}
                onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
                rows={2}
                className="w-full bg-gray-800 text-white rounded-lg px-3 py-2 text-sm border border-gray-700 focus:border-cyan-600 outline-none focus:ring-2 focus:ring-cyan-500/50 transition-all resize-none"
                placeholder="Brief description of this skill..."
              />
            </div>

            {/* Category + Difficulty */}
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-gray-400 text-xs uppercase tracking-wide block mb-1">Category</label>
                <select
                  value={form.category}
                  onChange={(e) => setForm((f) => ({ ...f, category: e.target.value as SkillCategory }))}
                  className="w-full bg-gray-800 text-white rounded-lg px-3 py-2 text-sm border border-gray-700 focus:border-cyan-600 outline-none focus:ring-2 focus:ring-cyan-500/50 transition-all"
                >
                  {CATEGORIES.map((c) => (
                    <option key={c} value={c} className="capitalize">{c}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="text-gray-400 text-xs uppercase tracking-wide block mb-1">Difficulty</label>
                <select
                  value={form.difficulty}
                  onChange={(e) => setForm((f) => ({ ...f, difficulty: e.target.value as DifficultyLevel }))}
                  className="w-full bg-gray-800 text-white rounded-lg px-3 py-2 text-sm border border-gray-700 focus:border-cyan-600 outline-none focus:ring-2 focus:ring-cyan-500/50 transition-all"
                >
                  {DIFFICULTIES.map((d) => (
                    <option key={d} value={d} className="capitalize">{d}</option>
                  ))}
                </select>
              </div>
            </div>

            {/* Progress + Hours */}
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-gray-400 text-xs uppercase tracking-wide block mb-1">Progress</label>
                <select
                  value={form.progress}
                  onChange={(e) => setForm((f) => ({ ...f, progress: e.target.value as ProgressState }))}
                  className="w-full bg-gray-800 text-white rounded-lg px-3 py-2 text-sm border border-gray-700 focus:border-cyan-600 outline-none focus:ring-2 focus:ring-cyan-500/50 transition-all"
                >
                  <option value="not_started">Not Started</option>
                  <option value="in_progress">In Progress</option>
                  <option value="completed">Completed</option>
                </select>
              </div>
              <div>
                <label className="text-gray-400 text-xs uppercase tracking-wide block mb-1">
                  Est. Hours
                </label>
                <input
                  type="number"
                  min={1}
                  value={form.estimatedHours}
                  onChange={(e) => setForm((f) => ({ ...f, estimatedHours: Number(e.target.value) }))}
                  className={clsx(
                    'w-full bg-gray-800 text-white rounded-lg px-3 py-2 text-sm border outline-none focus:ring-2 focus:ring-cyan-500/50 transition-all',
                    errors.estimatedHours ? 'border-red-500' : 'border-gray-700 focus:border-cyan-600'
                  )}
                />
                {errors.estimatedHours && (
                  <p className="text-red-400 text-xs mt-1">{errors.estimatedHours}</p>
                )}
              </div>
            </div>

            {/* Tags */}
            <div>
              <label className="text-gray-400 text-xs uppercase tracking-wide block mb-1">
                Tags (comma-separated)
              </label>
              <input
                type="text"
                value={form.tags}
                onChange={(e) => setForm((f) => ({ ...f, tags: e.target.value }))}
                className="w-full bg-gray-800 text-white rounded-lg px-3 py-2 text-sm border border-gray-700 focus:border-cyan-600 outline-none focus:ring-2 focus:ring-cyan-500/50 transition-all"
                placeholder="frontend, javascript, web"
              />
            </div>

            {/* Notes */}
            <div>
              <label className="text-gray-400 text-xs uppercase tracking-wide block mb-1">Notes</label>
              <textarea
                value={form.notes}
                onChange={(e) => setForm((f) => ({ ...f, notes: e.target.value }))}
                rows={2}
                className="w-full bg-gray-800 text-white rounded-lg px-3 py-2 text-sm border border-gray-700 focus:border-cyan-600 outline-none focus:ring-2 focus:ring-cyan-500/50 transition-all resize-none"
                placeholder="Personal notes, progress updates..."
              />
            </div>

            {/* Resources */}
            <div>
              <label className="text-gray-400 text-xs uppercase tracking-wide block mb-1.5">
                Learning Resources
              </label>
              {form.resources.map((r) => (
                <div
                  key={r.id}
                  className="flex items-center gap-2 mb-1.5 bg-gray-800 rounded-lg px-2.5 py-1.5"
                >
                  <div className="min-w-0 flex-1">
                    <p className="text-white text-xs truncate">{r.title}</p>
                    <p className="text-gray-500 text-[10px] truncate">{r.url}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => removeResource(r.id)}
                    className="text-gray-500 hover:text-red-400 flex-shrink-0"
                  >
                    <Trash2 size={12} />
                  </button>
                </div>
              ))}
              <div className="space-y-1.5 mt-2">
                <input
                  type="text"
                  value={newResource.title}
                  onChange={(e) => setNewResource((r) => ({ ...r, title: e.target.value }))}
                  className="w-full bg-gray-800 text-white rounded-lg px-3 py-1.5 text-xs border border-gray-700 focus:border-cyan-600 outline-none"
                  placeholder="Resource title"
                />
                <div className="flex gap-1.5">
                  <input
                    type="url"
                    value={newResource.url}
                    onChange={(e) => setNewResource((r) => ({ ...r, url: e.target.value }))}
                    className="flex-1 bg-gray-800 text-white rounded-lg px-3 py-1.5 text-xs border border-gray-700 focus:border-cyan-600 outline-none"
                    placeholder="https://..."
                  />
                  <select
                    value={newResource.type}
                    onChange={(e) =>
                      setNewResource((r) => ({
                        ...r,
                        type: e.target.value as Resource['type'],
                      }))
                    }
                    className="bg-gray-800 text-white rounded-lg px-2 py-1.5 text-xs border border-gray-700 focus:border-cyan-600 outline-none"
                  >
                    {RESOURCE_TYPES.map((t) => (
                      <option key={t} value={t}>{t}</option>
                    ))}
                  </select>
                </div>
                <button
                  type="button"
                  onClick={addResource}
                  disabled={!newResource.title || !newResource.url}
                  className="w-full flex items-center justify-center gap-1.5 py-1.5 rounded-lg border border-dashed border-gray-700 hover:border-cyan-600 text-gray-500 hover:text-cyan-400 text-xs transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  <Plus size={12} />
                  Add Resource
                </button>
              </div>
            </div>
          </div>

          {/* Submit */}
          <div className="sticky bottom-0 p-4 border-t border-gray-800 bg-gray-900 flex gap-2">
            <button
              type="button"
              onClick={closeSidebar}
              className="flex-1 py-2 rounded-lg border border-gray-700 text-gray-300 hover:bg-gray-800 text-sm font-medium transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="flex-1 py-2 rounded-lg bg-cyan-600 hover:bg-cyan-500 text-white text-sm font-medium transition-colors"
            >
              {sidebarMode === 'add' ? 'Add Skill' : 'Save Changes'}
            </button>
          </div>
        </form>
      )}
    </div>
  );
}

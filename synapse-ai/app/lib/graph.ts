import { SkillNode, SkillEdge, LearningPath, AISuggestion, ProgressState } from '../types';

/**
 * Performs a topological sort on the skill graph using Kahn's algorithm.
 * Returns node IDs in dependency-first order.
 */
export function topologicalSort(nodes: SkillNode[], edges: SkillEdge[]): string[] {
  const nodeIds = nodes.map((n) => n.id);
  const inDegree: Record<string, number> = {};
  const adjacency: Record<string, string[]> = {};

  for (const id of nodeIds) {
    inDegree[id] = 0;
    adjacency[id] = [];
  }

  for (const edge of edges) {
    if (inDegree[edge.target] !== undefined) {
      inDegree[edge.target]++;
    }
    if (adjacency[edge.source]) {
      adjacency[edge.source].push(edge.target);
    }
  }

  const queue: string[] = nodeIds.filter((id) => inDegree[id] === 0);
  const result: string[] = [];

  while (queue.length > 0) {
    const current = queue.shift()!;
    result.push(current);
    for (const neighbor of adjacency[current]) {
      inDegree[neighbor]--;
      if (inDegree[neighbor] === 0) {
        queue.push(neighbor);
      }
    }
  }

  // Append any nodes not visited (cycle detection fallback)
  const visited = new Set(result);
  for (const id of nodeIds) {
    if (!visited.has(id)) result.push(id);
  }

  return result;
}

/**
 * Computes the optimized learning path starting from nodes with no prerequisites
 * through to target nodes, prioritising completed prerequisites.
 */
export function computeLearningPath(
  nodes: SkillNode[],
  edges: SkillEdge[]
): LearningPath {
  const sorted = topologicalSort(nodes, edges);
  const nodeMap = new Map(nodes.map((n) => [n.id, n]));

  const completedCount = nodes.filter((n) => n.progress === 'completed').length;
  const totalHours = sorted.reduce((acc, id) => {
    const node = nodeMap.get(id);
    return node ? acc + node.estimatedHours : acc;
  }, 0);

  return {
    nodeIds: sorted,
    totalHours,
    completedCount,
    totalCount: nodes.length,
  };
}

/**
 * Returns IDs of nodes that the given node depends on (predecessors).
 */
export function getDependencies(nodeId: string, edges: SkillEdge[]): string[] {
  return edges.filter((e) => e.target === nodeId).map((e) => e.source);
}

/**
 * Returns IDs of nodes that depend on the given node (successors).
 */
export function getDependents(nodeId: string, edges: SkillEdge[]): string[] {
  return edges.filter((e) => e.source === nodeId).map((e) => e.target);
}

/**
 * Detects whether adding a new edge from `source` to `target` would create a cycle.
 */
export function wouldCreateCycle(
  source: string,
  target: string,
  edges: SkillEdge[]
): boolean {
  // DFS from target; if we can reach source, adding source->target creates a cycle
  const adjacency: Record<string, string[]> = {};
  for (const edge of edges) {
    if (!adjacency[edge.source]) adjacency[edge.source] = [];
    adjacency[edge.source].push(edge.target);
  }

  const visited = new Set<string>();
  const stack = [target];
  while (stack.length > 0) {
    const current = stack.pop()!;
    if (current === source) return true;
    if (visited.has(current)) continue;
    visited.add(current);
    for (const neighbor of adjacency[current] ?? []) {
      stack.push(neighbor);
    }
  }
  return false;
}

/**
 * Checks whether all prerequisites for a node are completed.
 */
export function arePrerequisitesMet(
  nodeId: string,
  nodes: SkillNode[],
  edges: SkillEdge[]
): boolean {
  const deps = getDependencies(nodeId, edges);
  if (deps.length === 0) return true;
  const nodeMap = new Map(nodes.map((n) => [n.id, n]));
  return deps.every((depId) => nodeMap.get(depId)?.progress === 'completed');
}

/**
 * Generates AI-driven suggestions based on the current graph state.
 */
export function generateAISuggestions(
  nodes: SkillNode[],
  edges: SkillEdge[]
): AISuggestion[] {
  const suggestions: AISuggestion[] = [];
  const nodeMap = new Map(nodes.map((n) => [n.id, n]));

  if (nodes.length === 0) {
    suggestions.push({
      id: 'welcome',
      type: 'encouragement',
      title: 'Welcome to Synapse AI',
      message:
        'Start building your learning graph by clicking "Add Skill" to create your first skill node.',
      priority: 'high',
    });
    return suggestions;
  }

  const completed = nodes.filter((n) => n.progress === 'completed');
  const inProgress = nodes.filter((n) => n.progress === 'in_progress');
  const notStarted = nodes.filter((n) => n.progress === 'not_started');

  // Encouragement messages
  if (completed.length > 0 && completed.length === nodes.length) {
    suggestions.push({
      id: 'all_done',
      type: 'encouragement',
      title: '🎉 All skills completed!',
      message:
        'Amazing work! You have mastered all skills in your graph. Consider adding advanced topics to continue growing.',
      priority: 'high',
    });
    return suggestions;
  }

  if (completed.length > 0) {
    const pct = Math.round((completed.length / nodes.length) * 100);
    suggestions.push({
      id: 'progress_encouragement',
      type: 'encouragement',
      title: `${pct}% Complete — Keep Going!`,
      message: `You've completed ${completed.length} of ${nodes.length} skills. Great progress!`,
      priority: 'low',
    });
  }

  // Suggest next skills whose prerequisites are all met and haven't started
  const readyToStart = notStarted.filter((node) =>
    arePrerequisitesMet(node.id, nodes, edges)
  );

  if (readyToStart.length > 0) {
    // Sort by difficulty and estimated hours (easier first)
    const difficultyOrder: Record<string, number> = {
      beginner: 0,
      intermediate: 1,
      advanced: 2,
      expert: 3,
    };
    readyToStart.sort((a, b) => {
      const diff = difficultyOrder[a.difficulty] - difficultyOrder[b.difficulty];
      return diff !== 0 ? diff : a.estimatedHours - b.estimatedHours;
    });

    const top = readyToStart.slice(0, 3);
    for (const node of top) {
      suggestions.push({
        id: `next_${node.id}`,
        type: 'next_skill',
        title: `Ready to start: ${node.name}`,
        message: `All prerequisites for "${node.name}" are complete. Start this ${node.difficulty} skill (est. ${node.estimatedHours}h).`,
        relatedSkillId: node.id,
        priority: readyToStart.indexOf(node) === 0 ? 'high' : 'medium',
      });
    }
  }

  // Warn about skills in-progress for a long time without dependencies met
  for (const node of inProgress) {
    const deps = getDependencies(node.id, edges);
    const unmetDeps = deps.filter(
      (depId) => nodeMap.get(depId)?.progress !== 'completed'
    );
    if (unmetDeps.length > 0) {
      const depNames = unmetDeps
        .map((id) => nodeMap.get(id)?.name ?? id)
        .join(', ');
      suggestions.push({
        id: `dep_warning_${node.id}`,
        type: 'missing_dependency',
        title: `Unmet prerequisites for ${node.name}`,
        message: `Complete "${depNames}" before focusing on "${node.name}" for the most effective learning path.`,
        relatedSkillId: node.id,
        priority: 'medium',
      });
    }
  }

  // Detect isolated nodes (no edges) and suggest connecting them
  const connectedNodes = new Set<string>();
  for (const edge of edges) {
    connectedNodes.add(edge.source);
    connectedNodes.add(edge.target);
  }
  const isolated = nodes.filter(
    (n) => !connectedNodes.has(n.id) && n.progress !== 'completed'
  );
  if (isolated.length > 0 && nodes.length > 1) {
    suggestions.push({
      id: 'isolated_nodes',
      type: 'optimization',
      title: 'Connect isolated skills',
      message: `${isolated.length} skill(s) have no dependencies defined. Connect them to build a proper learning path: ${isolated
        .slice(0, 3)
        .map((n) => n.name)
        .join(', ')}.`,
      priority: 'medium',
    });
  }

  // Suggest adding resources if nodes lack them
  const noResources = nodes.filter((n) => n.resources.length === 0 && n.progress !== 'completed');
  if (noResources.length > 0) {
    suggestions.push({
      id: 'add_resources',
      type: 'optimization',
      title: 'Add learning resources',
      message: `${noResources.length} skill(s) have no resources linked. Adding articles, videos, or courses helps track your learning.`,
      priority: 'low',
    });
  }

  return suggestions.slice(0, 6);
}

/**
 * Returns the next recommended skill to work on given current progress.
 */
export function getNextRecommendedSkill(
  nodes: SkillNode[],
  edges: SkillEdge[]
): SkillNode | null {
  const sorted = topologicalSort(nodes, edges);
  const nodeMap = new Map(nodes.map((n) => [n.id, n]));

  // Prefer in-progress skills first
  for (const id of sorted) {
    const node = nodeMap.get(id);
    if (node?.progress === 'in_progress') return node;
  }

  // Then find first not-started with all prerequisites met
  for (const id of sorted) {
    const node = nodeMap.get(id);
    if (
      node?.progress === 'not_started' &&
      arePrerequisitesMet(id, nodes, edges)
    ) {
      return node;
    }
  }

  return null;
}

/**
 * Computes progress statistics for the dashboard.
 */
export function computeStats(nodes: SkillNode[], edges: SkillEdge[]) {
  const total = nodes.length;
  const completed = nodes.filter((n) => n.progress === 'completed').length;
  const inProgress = nodes.filter((n) => n.progress === 'in_progress').length;
  const notStarted = nodes.filter((n) => n.progress === 'not_started').length;
  const totalHours = nodes.reduce((a, n) => a + n.estimatedHours, 0);
  const completedHours = nodes
    .filter((n) => n.progress === 'completed')
    .reduce((a, n) => a + n.estimatedHours, 0);

  return {
    total,
    completed,
    inProgress,
    notStarted,
    totalHours,
    completedHours,
    completionPct: total > 0 ? Math.round((completed / total) * 100) : 0,
    connectionCount: edges.length,
  };
}

export const PROGRESS_LABELS: Record<ProgressState, string> = {
  not_started: 'Not Started',
  in_progress: 'In Progress',
  completed: 'Completed',
};

export const PROGRESS_COLORS: Record<ProgressState, string> = {
  not_started: '#6b7280',
  in_progress: '#f59e0b',
  completed: '#10b981',
};

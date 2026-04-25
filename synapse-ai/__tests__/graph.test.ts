import {
  topologicalSort,
  computeLearningPath,
  wouldCreateCycle,
  arePrerequisitesMet,
  generateAISuggestions,
  getNextRecommendedSkill,
  computeStats,
  getDependencies,
  getDependents,
} from '../app/lib/graph';
import { SkillNode, SkillEdge } from '../app/types';

// ─── Helpers ──────────────────────────────────────────────────────────────────

function makeNode(
  id: string,
  progress: SkillNode['progress'] = 'not_started',
  overrides: Partial<SkillNode> = {}
): SkillNode {
  return {
    id,
    name: `Skill ${id}`,
    description: '',
    category: 'programming',
    difficulty: 'beginner',
    progress,
    estimatedHours: 10,
    resources: [],
    tags: [],
    createdAt: Date.now(),
    notes: '',
    ...overrides,
  };
}

function makeEdge(source: string, target: string): SkillEdge {
  return { id: `${source}->${target}`, source, target };
}

// ─── topologicalSort ──────────────────────────────────────────────────────────

describe('topologicalSort', () => {
  it('returns empty array for empty graph', () => {
    expect(topologicalSort([], [])).toEqual([]);
  });

  it('sorts a simple chain a → b → c', () => {
    const nodes = [makeNode('c'), makeNode('a'), makeNode('b')];
    const edges = [makeEdge('a', 'b'), makeEdge('b', 'c')];
    const sorted = topologicalSort(nodes, edges);
    expect(sorted.indexOf('a')).toBeLessThan(sorted.indexOf('b'));
    expect(sorted.indexOf('b')).toBeLessThan(sorted.indexOf('c'));
  });

  it('handles a diamond dependency (a → b, a → c, b → d, c → d)', () => {
    const nodes = ['a', 'b', 'c', 'd'].map((id) => makeNode(id));
    const edges = [
      makeEdge('a', 'b'),
      makeEdge('a', 'c'),
      makeEdge('b', 'd'),
      makeEdge('c', 'd'),
    ];
    const sorted = topologicalSort(nodes, edges);
    expect(sorted.indexOf('a')).toBeLessThan(sorted.indexOf('d'));
    expect(sorted.indexOf('b')).toBeLessThan(sorted.indexOf('d'));
    expect(sorted.indexOf('c')).toBeLessThan(sorted.indexOf('d'));
  });

  it('includes all nodes even when no edges', () => {
    const nodes = ['x', 'y', 'z'].map((id) => makeNode(id));
    const sorted = topologicalSort(nodes, []);
    expect(sorted).toHaveLength(3);
    expect(sorted).toContain('x');
    expect(sorted).toContain('y');
    expect(sorted).toContain('z');
  });
});

// ─── wouldCreateCycle ─────────────────────────────────────────────────────────

describe('wouldCreateCycle', () => {
  it('returns false when there is no cycle', () => {
    const edges = [makeEdge('a', 'b'), makeEdge('b', 'c')];
    expect(wouldCreateCycle('c', 'd', edges)).toBe(false);
  });

  it('returns true when the edge would close a cycle', () => {
    // a → b → c; adding c → a creates cycle
    const edges = [makeEdge('a', 'b'), makeEdge('b', 'c')];
    expect(wouldCreateCycle('c', 'a', edges)).toBe(true);
  });

  it('returns false for a self-loop check (no path from target to source via empty graph)', () => {
    expect(wouldCreateCycle('a', 'b', [])).toBe(false);
  });

  it('returns true for direct self-loop attempt', () => {
    // Source equals target means target → ... → source = source → ... → source immediately
    expect(wouldCreateCycle('a', 'a', [])).toBe(true);
  });
});

// ─── arePrerequisitesMet ──────────────────────────────────────────────────────

describe('arePrerequisitesMet', () => {
  it('returns true when node has no prerequisites', () => {
    const nodes = [makeNode('a'), makeNode('b')];
    expect(arePrerequisitesMet('a', nodes, [])).toBe(true);
  });

  it('returns true when all prerequisites are completed', () => {
    const nodes = [makeNode('a', 'completed'), makeNode('b', 'not_started')];
    const edges = [makeEdge('a', 'b')];
    expect(arePrerequisitesMet('b', nodes, edges)).toBe(true);
  });

  it('returns false when a prerequisite is not completed', () => {
    const nodes = [makeNode('a', 'in_progress'), makeNode('b', 'not_started')];
    const edges = [makeEdge('a', 'b')];
    expect(arePrerequisitesMet('b', nodes, edges)).toBe(false);
  });

  it('returns false when one of multiple prerequisites is incomplete', () => {
    const nodes = [
      makeNode('a', 'completed'),
      makeNode('b', 'not_started'),
      makeNode('c', 'not_started'),
    ];
    const edges = [makeEdge('a', 'c'), makeEdge('b', 'c')];
    expect(arePrerequisitesMet('c', nodes, edges)).toBe(false);
  });
});

// ─── getDependencies / getDependents ──────────────────────────────────────────

describe('getDependencies', () => {
  it('returns predecessors of a node', () => {
    const edges = [makeEdge('a', 'c'), makeEdge('b', 'c'), makeEdge('c', 'd')];
    expect(getDependencies('c', edges)).toEqual(expect.arrayContaining(['a', 'b']));
    expect(getDependencies('c', edges)).toHaveLength(2);
  });

  it('returns empty array when no predecessors', () => {
    const edges = [makeEdge('a', 'b')];
    expect(getDependencies('a', edges)).toEqual([]);
  });
});

describe('getDependents', () => {
  it('returns successors of a node', () => {
    const edges = [makeEdge('a', 'b'), makeEdge('a', 'c')];
    expect(getDependents('a', edges)).toEqual(expect.arrayContaining(['b', 'c']));
    expect(getDependents('a', edges)).toHaveLength(2);
  });
});

// ─── computeLearningPath ──────────────────────────────────────────────────────

describe('computeLearningPath', () => {
  it('returns zero counts for empty graph', () => {
    const path = computeLearningPath([], []);
    expect(path.totalCount).toBe(0);
    expect(path.completedCount).toBe(0);
    expect(path.totalHours).toBe(0);
  });

  it('sums estimatedHours correctly', () => {
    const nodes = [
      makeNode('a', 'completed', { estimatedHours: 5 }),
      makeNode('b', 'not_started', { estimatedHours: 15 }),
    ];
    const path = computeLearningPath(nodes, [makeEdge('a', 'b')]);
    expect(path.totalHours).toBe(20);
    expect(path.completedCount).toBe(1);
  });
});

// ─── computeStats ─────────────────────────────────────────────────────────────

describe('computeStats', () => {
  it('computes 0 pct for empty graph', () => {
    expect(computeStats([], []).completionPct).toBe(0);
  });

  it('computes 100% when all nodes are completed', () => {
    const nodes = [makeNode('a', 'completed'), makeNode('b', 'completed')];
    expect(computeStats(nodes, []).completionPct).toBe(100);
  });

  it('computes 50% for half completed', () => {
    const nodes = [makeNode('a', 'completed'), makeNode('b', 'not_started')];
    expect(computeStats(nodes, []).completionPct).toBe(50);
  });

  it('counts connectionCount from edges', () => {
    const nodes = ['a', 'b', 'c'].map((id) => makeNode(id));
    const edges = [makeEdge('a', 'b'), makeEdge('b', 'c')];
    expect(computeStats(nodes, edges).connectionCount).toBe(2);
  });
});

// ─── getNextRecommendedSkill ──────────────────────────────────────────────────

describe('getNextRecommendedSkill', () => {
  it('returns null for empty graph', () => {
    expect(getNextRecommendedSkill([], [])).toBeNull();
  });

  it('returns in-progress skill over not-started', () => {
    const nodes = [
      makeNode('a', 'not_started'),
      makeNode('b', 'in_progress'),
    ];
    const result = getNextRecommendedSkill(nodes, []);
    expect(result?.id).toBe('b');
  });

  it('skips not-started with unmet prerequisites', () => {
    const nodes = [
      makeNode('a', 'not_started'),
      makeNode('b', 'not_started'),
    ];
    // b depends on a (not completed)
    const edges = [makeEdge('a', 'b')];
    const result = getNextRecommendedSkill(nodes, edges);
    expect(result?.id).toBe('a'); // a has no prerequisites
  });

  it('returns null when all skills are completed', () => {
    const nodes = [makeNode('a', 'completed'), makeNode('b', 'completed')];
    expect(getNextRecommendedSkill(nodes, [])).toBeNull();
  });
});

// ─── generateAISuggestions ────────────────────────────────────────────────────

describe('generateAISuggestions', () => {
  it('returns welcome suggestion for empty graph', () => {
    const suggestions = generateAISuggestions([], []);
    expect(suggestions).toHaveLength(1);
    expect(suggestions[0].type).toBe('encouragement');
    expect(suggestions[0].id).toBe('welcome');
  });

  it('returns all-done suggestion when all skills completed', () => {
    const nodes = [makeNode('a', 'completed'), makeNode('b', 'completed')];
    const suggestions = generateAISuggestions(nodes, []);
    expect(suggestions.some((s) => s.id === 'all_done')).toBe(true);
  });

  it('suggests next_skill for ready-to-start nodes', () => {
    const nodes = [
      makeNode('a', 'completed'),
      makeNode('b', 'not_started'),
    ];
    const edges = [makeEdge('a', 'b')];
    const suggestions = generateAISuggestions(nodes, edges);
    expect(suggestions.some((s) => s.type === 'next_skill')).toBe(true);
  });

  it('warns about missing dependencies for in-progress nodes', () => {
    const nodes = [
      makeNode('a', 'not_started'),   // prerequisite not completed
      makeNode('b', 'in_progress'),   // but b is in progress
    ];
    const edges = [makeEdge('a', 'b')];
    const suggestions = generateAISuggestions(nodes, edges);
    expect(suggestions.some((s) => s.type === 'missing_dependency')).toBe(true);
  });

  it('suggests connecting isolated nodes when more than 1 node exists', () => {
    const nodes = [makeNode('a'), makeNode('b'), makeNode('c')];
    const suggestions = generateAISuggestions(nodes, []);
    expect(suggestions.some((s) => s.id === 'isolated_nodes')).toBe(true);
  });

  it('never returns more than 6 suggestions', () => {
    const nodes = Array.from({ length: 20 }, (_, i) => makeNode(`n${i}`));
    const suggestions = generateAISuggestions(nodes, []);
    expect(suggestions.length).toBeLessThanOrEqual(6);
  });
});

export type ProgressState = 'not_started' | 'in_progress' | 'completed';

export type DifficultyLevel = 'beginner' | 'intermediate' | 'advanced' | 'expert';

export type SkillCategory =
  | 'programming'
  | 'mathematics'
  | 'science'
  | 'design'
  | 'language'
  | 'business'
  | 'other';

export interface Resource {
  id: string;
  title: string;
  url: string;
  type: 'article' | 'video' | 'course' | 'book' | 'other';
}

export interface SkillNode {
  id: string;
  name: string;
  description: string;
  category: SkillCategory;
  difficulty: DifficultyLevel;
  progress: ProgressState;
  estimatedHours: number;
  resources: Resource[];
  tags: string[];
  createdAt: number;
  completedAt?: number;
  notes: string;
}

export interface SkillEdge {
  id: string;
  source: string;
  target: string;
  label?: string;
}

export interface LearningPath {
  nodeIds: string[];
  totalHours: number;
  completedCount: number;
  totalCount: number;
}

export interface AISuggestion {
  id: string;
  type: 'next_skill' | 'missing_dependency' | 'optimization' | 'encouragement';
  title: string;
  message: string;
  relatedSkillId?: string;
  priority: 'high' | 'medium' | 'low';
}

export interface GraphState {
  nodes: SkillNode[];
  edges: SkillEdge[];
}

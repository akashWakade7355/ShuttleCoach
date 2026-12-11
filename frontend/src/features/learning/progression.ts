import type { Lesson, LearningWorld } from './curriculum';
import type { SessionRecord } from '../practice/model';

export type Reflection = 'Comfortable' | 'Need more practice' | 'Found it difficult';
export type LessonStatus = 'locked' | 'coming-soon' | 'available' | 'in-progress' | 'completed';
export type LessonProgress = {
  version: number;
  reviewed: number;
  correct: number[];
  selfReported?: boolean;
  reflection?: Reflection;
  completedAt?: string;
  practiceSessionId?: string;
};
export type Progress = Record<string, LessonProgress>;
export const reflections: readonly Reflection[] = ['Comfortable', 'Need more practice', 'Found it difficult'];

export function progressFor(progress: Progress, lesson: Lesson): LessonProgress | undefined {
  const value = progress[lesson.id];
  return value?.version === lesson.version ? value : undefined;
}

function meetsCriteria(lesson: Lesson, entry: LessonProgress, appTimed: boolean) {
  const content = lesson.content;
  if (!content) return false;
  return content.criteria.every((criterion) => {
    switch (criterion) {
      case 'review': return entry.reviewed >= content.blocks.length;
      case 'knowledge': return Boolean(content.questions?.length) &&
        content.questions!.every((_, index) => entry.correct.includes(index));
      case 'self-report': return entry.selfReported === true;
      case 'app-timed': return appTimed;
    }
  });
}

function hasCompletion(lesson: Lesson, entry: LessonProgress | undefined) {
  return Boolean(entry?.completedAt && meetsCriteria(lesson, entry, Boolean(entry.practiceSessionId)));
}

export function missingPrerequisite(lesson: Lesson, progress: Progress, catalog: Record<string, Lesson>) {
  const visiting = new Set<string>([lesson.id]);
  function satisfied(id: string): boolean {
    const requirement = catalog[id];
    if (!requirement || visiting.has(id) || !hasCompletion(requirement, progressFor(progress, requirement))) return false;
    visiting.add(id);
    const complete = requirement.prerequisiteIds.every(satisfied);
    visiting.delete(id);
    return complete;
  }
  return lesson.prerequisiteIds.find((id) => !satisfied(id));
}

export function lessonStatus(lesson: Lesson, progress: Progress, catalog: Record<string, Lesson>): LessonStatus {
  if (missingPrerequisite(lesson, progress, catalog)) return 'locked';
  if (!lesson.content) return 'coming-soon';
  const entry = progressFor(progress, lesson);
  return hasCompletion(lesson, entry) ? 'completed' : entry ? 'in-progress' : 'available';
}

export function currentLesson(lessons: readonly Lesson[], progress: Progress, catalog: Record<string, Lesson>) {
  return lessons.find((lesson) => {
    const status = lessonStatus(lesson, progress, catalog);
    return status === 'available' || status === 'in-progress';
  });
}

export function completedWorld(world: LearningWorld, progress: Progress, catalog: Record<string, Lesson>) {
  return world.lessons.every((lesson) => lessonStatus(lesson, progress, catalog) === 'completed');
}

export function guidedEvidence(lesson: Lesson, records: readonly SessionRecord[]) {
  const plan = lesson.content?.exercise?.plan;
  if (!plan) return undefined;
  return records.find((record) => record.learning?.lessonId === lesson.id &&
    record.learning.version === lesson.version && record.status === 'complete' && record.timedReps === plan.reps);
}

export function canComplete(lesson: Lesson, progress: LessonProgress, evidence?: SessionRecord) {
  return meetsCriteria(lesson, progress, Boolean(evidence && guidedEvidence(lesson, [evidence])));
}

export type LessonAction = { type: 'begin' } | { type: 'review'; index: number } |
  { type: 'answer'; question: number; option: number } | { type: 'self-report' } |
  { type: 'reflect'; reflection: Reflection } | { type: 'complete'; evidence?: SessionRecord; at: string };

export function updateProgress(progress: Progress, lesson: Lesson, catalog: Record<string, Lesson>, action: LessonAction): Progress {
  const content = lesson.content;
  if (!content || missingPrerequisite(lesson, progress, catalog)) return progress;
  const old = progressFor(progress, lesson);
  const entry = old ?? { version: lesson.version, reviewed: 0, correct: [] };
  let next = entry;

  switch (action.type) {
    case 'begin': break;
    case 'review':
      if (action.index !== entry.reviewed || !content.blocks[action.index]) return progress;
      next = { ...entry, reviewed: entry.reviewed + 1 };
      break;
    case 'answer':
      if (entry.reviewed < content.blocks.length ||
        content.questions?.[action.question]?.correct !== action.option || entry.correct.includes(action.question)) return progress;
      next = { ...entry, correct: [...entry.correct, action.question] };
      break;
    case 'self-report':
      if (entry.reviewed < content.blocks.length || !content.criteria.includes('self-report') || entry.selfReported) return progress;
      next = { ...entry, selfReported: true };
      break;
    case 'reflect':
      if (!reflections.includes(action.reflection) || entry.reflection === action.reflection) return progress;
      next = { ...entry, reflection: action.reflection };
      break;
    case 'complete':
      if (hasCompletion(lesson, entry) || !canComplete(lesson, entry, action.evidence)) return progress;
      next = { ...entry, completedAt: action.at, ...(action.evidence ? { practiceSessionId: action.evidence.id } : {}) };
      break;
  }
  return old === next ? progress : { ...progress, [lesson.id]: next };
}

export function decodeProgress(raw: string | null): Progress {
  if (raw === null) return {};
  const parsed = JSON.parse(raw) as { schema?: unknown; lessons?: unknown } | null;
  if (parsed?.schema !== 1 || !parsed.lessons || typeof parsed.lessons !== 'object' || Array.isArray(parsed.lessons)) {
    throw new Error('Unrecognised learning progress');
  }
  const entries = Object.entries(parsed.lessons);
  for (const [id, value] of entries) {
    if (!value || typeof value !== 'object' || !Number.isInteger(value.version) || value.version < 1 ||
      !Number.isInteger(value.reviewed) || value.reviewed < 0 || !Array.isArray(value.correct) ||
      value.correct.some((item: unknown) => typeof item !== 'number' || !Number.isInteger(item) || item < 0) ||
      (value.selfReported !== undefined && typeof value.selfReported !== 'boolean') ||
      (value.reflection !== undefined && !reflections.includes(value.reflection)) ||
      (value.practiceSessionId !== undefined && typeof value.practiceSessionId !== 'string') ||
      (value.completedAt !== undefined && (typeof value.completedAt !== 'string' ||
        !Number.isFinite(Date.parse(value.completedAt))))) {
      throw new Error(`Invalid progress entry: ${id}`);
    }
  }
  return Object.fromEntries(entries) as Progress;
}

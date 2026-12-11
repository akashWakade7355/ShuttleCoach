import type { SessionRecord } from '../practice/model';

export type Category = 'Practice' | 'Learning' | 'Consistency' | 'Milestone';
export type AchievementMark = 'shoe' | 'book' | 'court' | 'burst' | 'flag' | 'calendar' | 'trophy' | 'shuttle';
type Counter = 'sessions' | 'reps' | 'days' | 'lessons' | 'foundation' | 'challenge';
export type AchievementDefinition = {
  id: string; version: 1; title: string; category: Category; mark: AchievementMark;
  counter: Counter; target: number; requirement: string;
};

const definitions: readonly AchievementDefinition[] = [
  { id: 'first-step', version: 1, title: 'First Step', category: 'Practice', mark: 'shoe',
    counter: 'sessions', target: 1, requirement: 'Save your first practice with recorded time or a timed repetition.' },
  { id: 'getting-started', version: 1, title: 'Getting Started', category: 'Learning', mark: 'book',
    counter: 'lessons', target: 1, requirement: 'Complete one lesson in the Learning Journey.' },
  { id: 'court-regular', version: 1, title: 'Court Regular', category: 'Practice', mark: 'court',
    counter: 'sessions', target: 10, requirement: 'Save 10 practice sessions with recorded time or timed repetitions.' },
  { id: 'on-the-move', version: 1, title: 'On the Move', category: 'Practice', mark: 'burst',
    counter: 'reps', target: 100, requirement: 'Accumulate 100 app-timed repetitions across saved practice sessions.' },
  { id: 'foundation', version: 1, title: 'Foundation', category: 'Milestone', mark: 'flag',
    counter: 'foundation', target: 1, requirement: 'Complete all required lessons and the challenge in The First Step.' },
  { id: 'dedicated', version: 1, title: 'Dedicated', category: 'Consistency', mark: 'calendar',
    counter: 'days', target: 10, requirement: 'Record practice with timed activity on 10 distinct local calendar days.' },
  { id: 'first-challenge', version: 1, title: 'First Challenge', category: 'Milestone', mark: 'trophy',
    counter: 'challenge', target: 1, requirement: 'Complete the Foundation challenge in The First Step.' },
  { id: 'training-habit', version: 1, title: 'Training Habit', category: 'Consistency', mark: 'shuttle',
    counter: 'sessions', target: 25, requirement: 'Save 25 practice sessions with recorded time or timed repetitions.' },
];

export type AchievementCounters = Partial<Record<Counter, number>>;
export type Achievement = AchievementDefinition & {
  value?: number; state: 'unlocked' | 'in-progress' | 'locked' | 'unavailable';
};

export function hasTimedPractice(record: SessionRecord) {
  return (record.status === 'complete' || record.status === 'stopped') &&
    ((Number.isFinite(record.seconds) && record.seconds > 0) || (Number.isFinite(record.timedReps) && record.timedReps > 0));
}

export function getAchievements(counters: AchievementCounters): Achievement[] {
  return definitions.map((definition) => {
    const current = counters[definition.counter];
    const value = current === undefined ? undefined : Math.min(definition.target, Math.max(0, current));
    const state = value === undefined ? 'unavailable' : value === definition.target ? 'unlocked' : value > 0 ? 'in-progress' : 'locked';
    return { ...definition, value, state };
  });
}

export const achievementKey = ({ id, version }: Achievement) => `${id}@${version}`;

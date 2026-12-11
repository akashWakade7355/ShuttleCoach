import { useMemo } from 'react';
import { summarize, sessionDate } from '@/features/history/calendar';
import { lessons, lessonById, worlds } from '@/features/learning/curriculum';
import { useLearning } from '@/features/learning/LearningContext';
import { completedWorld, currentLesson, lessonStatus } from '@/features/learning/progression';
import { useJournal } from '@/features/practice/JournalContext';
import { getAchievements, hasTimedPractice } from './achievements';

export function usePassportProgress() {
  const journal = useJournal();
  const learning = useLearning();
  const { records } = journal;
  const { progress } = learning;
  const practiceReady = journal.loaded && !journal.storageError;
  const learningReady = !learning.loading && learning.error !== 'read';

  const training = useMemo(() => {
    const entries = records.map((record) => ({ record, date: sessionDate(record) }));
    return { lifetime: summarize(entries), badgeStats: summarize(entries.filter(({ record }) => hasTimedPractice(record))) };
  }, [records]);

  const journey = useMemo(() => {
    const completed = new Set(lessons.filter((lesson) => lessonStatus(lesson, progress, lessonById) === 'completed').map(({ id }) => id));
    const next = currentLesson(lessons, progress, lessonById);
    const last = lessons.findLast(({ id }) => completed.has(id));
    const index = Math.max(0, worlds.findIndex(({ id }) => id === (next?.worldId ?? last?.worldId)));
    const world = worlds[index];
    const worldLessons = world.lessons.filter(({ content }) => Boolean(content));
    return {
      completed, world, index, next,
      worldComplete: worldLessons.filter(({ id }) => completed.has(id)).length, worldAvailable: worldLessons.length,
      overallAvailable: lessons.filter(({ content }) => Boolean(content)).length,
      foundation: completedWorld(worlds[0], progress, lessonById),
    };
  }, [progress]);

  const achievements = useMemo(() => getAchievements({
    sessions: practiceReady ? training.badgeStats.sessions : undefined,
    reps: practiceReady ? training.badgeStats.timedReps : undefined,
    days: practiceReady ? training.badgeStats.days : undefined,
    lessons: learningReady ? journey.completed.size : undefined,
    foundation: learningReady ? Number(journey.foundation) : undefined,
    challenge: learningReady ? Number(journey.completed.has(worlds[0].milestoneId)) : undefined,
  }), [practiceReady, learningReady, training, journey]);

  return { journal, learning, practiceReady, learningReady, training, journey, achievements };
}

import { durationLabel, type summarize } from '@/features/history/calendar';

export type Lifetime = ReturnType<typeof summarize>;

export function passMetrics(training: Lifetime) {
  return [
    { label: 'Training days', value: training.undated === training.sessions ? '—' : training.days.toLocaleString(), mark: 'calendar' },
    { label: 'Total sessions', value: training.sessions.toLocaleString(), mark: 'court' },
    { label: 'App-timed reps', value: training.timedReps?.toLocaleString() ?? '—', mark: 'burst' },
    { label: 'Recorded session time', value: durationLabel(training.seconds), mark: 'clock' },
  ] as const;
}

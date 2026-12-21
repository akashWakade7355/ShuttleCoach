export const legacyLevels = { L0: 'Easy', L1: 'Medium', L2: 'Hard' } as const;

export const destinations = [
  { id: 1, label: 'Front left' }, { id: 2, label: 'Front right' },
  { id: 3, label: 'Centre left' }, { id: 4, label: 'Centre right' },
  { id: 5, label: 'Back left' }, { id: 6, label: 'Back right' },
] as const;

export const targets = [
  { id: 1, label: 'Far back left' }, { id: 2, label: 'Far back right' },
  { id: 3, label: 'Mid left' }, { id: 4, label: 'Mid right' },
  { id: 5, label: 'Net left' }, { id: 6, label: 'Net right' },
] as const;

export const shots = [
  { id: 'Clear', text: 'High and deep', path: 'M3 19Q12 -2 21 19' },
  { id: 'Drop Shot', text: 'Soft touch over the net', path: 'M3 19Q16 1 21 17' },
  { id: 'Smash', text: 'Fast, downward attack', path: 'M3 5 21 19' },
  { id: 'Net Shot', text: 'Short control near the tape', path: 'M3 18Q12 7 21 18' },
  { id: 'Drive', text: 'Fast, flat trajectory', path: 'M3 13 21 11' },
] as const;

export type Shot = (typeof shots)[number]['id'];

export type PracticePlan = {
  quick?: { name: string; cycle: DrillCue[]; shuffle: boolean };
  level?: keyof typeof legacyLevels;
  players: number[];
  opponents: number[];
  shots: Shot[];
  reps: number;
  active: number;
  rest: number;
  ready: number;
};

export const initialPlan: PracticePlan = {
  players: [1, 2, 5, 6], opponents: [1, 2],
  shots: ['Clear', 'Drop Shot', 'Smash'], reps: 12, active: 8, rest: 4, ready: 5,
};

export type DrillCue = { player: number; opponent: number; shot: Shot };
export type IssuedCue = DrillCue & { rep: number };
export type PhaseTiming = { ready: number; active: number; recovery: number };
export type PaceFeedback = 'easy' | 'right' | 'fast';

export type SessionRecord = {
  id: string;
  date: string;
  plan: PracticePlan;
  timedReps: number;
  seconds: number;
  status: 'complete' | 'stopped';
  timing?: PhaseTiming;
  issuedCues?: IssuedCue[];
  pace?: PaceFeedback;
  learning?: { lessonId: string; version: number };
};

export function practiceName(plan: PracticePlan) {
  if (plan.quick) return plan.quick.name;
  const level = plan.level && legacyLevels[plan.level];
  return level ? `${level} shadow practice` : 'Shadow practice';
}

export function availableShots(players: number[]) {
  return shots.filter((shot) => shot.id !== 'Drive' || players.some((id) => id === 3 || id === 4));
}

export function movementName(id: number) {
  return destinations.find((zone) => zone.id === id)?.label ?? 'Centre base';
}

export function targetName(id: number) {
  return targets.find((zone) => zone.id === id)?.label ?? '';
}

export function duration(plan: PracticePlan) {
  return plan.ready + plan.reps * plan.active + (plan.reps - 1) * plan.rest;
}

export function clockText(seconds: number) {
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;
}

export function makeCues(plan: PracticePlan): DrillCue[] {
  if (plan.quick?.cycle.length) {
    const { cycle, shuffle } = plan.quick;
    const cues: DrillCue[] = [];
    while (cues.length < plan.reps) {
      const round = [...cycle];
      if (shuffle) {
        for (let i = round.length - 1; i > 0; i--) {
          const j = Math.floor(Math.random() * (i + 1));
          [round[i], round[j]] = [round[j], round[i]];
        }
        if (round.length > 1 && round[0].player === cues.at(-1)?.player) {
          [round[0], round[1]] = [round[1], round[0]];
        }
      }
      cues.push(...round);
    }
    return cues.slice(0, plan.reps);
  }
  const randomItem = <T,>(items: T[]) => items[Math.floor(Math.random() * items.length)];
  const pool = plan.shots.flatMap((shot) => {
    const players = shot === 'Drive' ? plan.players.filter((id) => id === 3 || id === 4) : plan.players;
    return players.map((player) => ({ player, shot }));
  });
  if (!pool.length || !plan.opponents.length) return [];

  return Array.from({ length: plan.reps }, (_, index) => ({
    ...(index === 0 ? pool[0] : randomItem(pool)),
    opponent: plan.opponents[index % plan.opponents.length],
  }));
}

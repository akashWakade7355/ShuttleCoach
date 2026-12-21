import type { DrillCue, PracticePlan, Shot } from './model';

type Difficulty = 'Beginner' | 'Intermediate' | 'Advanced';
function drill(
  id: string,
  name: string,
  focus: string,
  difficulty: Difficulty,
  reps: number,
  active: number,
  positions: number[],
  shuffle = false,
  attack = false,
) {
  const cycle: DrillCue[] = positions.map((player, i) => {
    const shot: Shot =
      player <= 2 ? 'Net Shot' : player <= 4 ? 'Drive' : attack ? 'Smash' : i % 2 ? 'Clear' : 'Drop Shot';
    const side = (player - 1) % 2;
    const opponent = (shot === 'Net Shot' || shot === 'Drop Shot' ? 5 : shot === 'Clear' ? 1 : 3) + side;
    return { player, opponent, shot };
  });
  const plan: PracticePlan = {
    players: [...new Set(positions)],
    opponents: [...new Set(cycle.map((c) => c.opponent))],
    shots: [...new Set(cycle.map((c) => c.shot))],
    reps,
    active,
    rest: 5,
    ready: 5,
    quick: { name, cycle, shuffle },
  };
  return { id, name, focus, difficulty, plan };
}

export const quickDrills = [
  drill(
    'lightning',
    'Lightning Feet',
    'React to shuffled front and side cues.',
    'Intermediate',
    12,
    5,
    [1, 4, 2, 3],
    true,
  ),
  drill('spider', 'Spider Court', 'Cover all six zones in a circuit.', 'Intermediate', 18, 5, [1, 3, 5, 6, 4, 2]),
  drill(
    'smash',
    'Smash Mode',
    'Alternate rear corners for shadow smashes.',
    'Advanced',
    12,
    10,
    [5, 6],
    false,
    true,
  ),
  drill('net', 'Net Ninja', 'Alternate soft touches at the net.', 'Beginner', 10, 7, [1, 2]),
  drill('base', 'Back to Base', 'Reset at centre after each diagonal run.', 'Beginner', 12, 10, [1, 6, 2, 5]),
  drill(
    'survival',
    'Survival Mode',
    'Keep pace through five shuffled circuits.',
    'Advanced',
    30,
    5,
    [1, 4, 5, 2, 3, 6],
    true,
    true,
  ),
];
export type QuickDrill = (typeof quickDrills)[number];

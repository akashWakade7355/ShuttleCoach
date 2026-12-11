import type { PracticePlan } from '../practice/model';

export type LessonType = 'Learn' | 'Demonstration' | 'Shadow practice' | 'Racket drill' | 'Game IQ' | 'Partner drill' | 'Challenge' | 'Revision';
export type Demonstration = 'court' | 'grip' | 'stance' | 'split';
export type LessonContentBlock = { title: string; body: string; visual?: Demonstration; tip?: string };
export type KnowledgeCheck = { question: string; options: readonly string[]; correct: number; explanation: string };
export type CompletionCriteria = 'review' | 'knowledge' | 'self-report' | 'app-timed';
export type LessonContent = {
  blocks: readonly LessonContentBlock[];
  criteria: readonly CompletionCriteria[];
  questions?: readonly KnowledgeCheck[];
  exercise?: { instruction: string; plan?: PracticePlan };
};
export type Lesson = {
  id: string;
  worldId: string;
  order: number;
  title: string;
  type: LessonType;
  prerequisiteIds: readonly string[];
  objective: string;
  minutes: number;
  equipment: readonly string[];
  partner: boolean;
  version: number;
  content?: LessonContent;
};
type LessonDraft = Omit<Lesson, 'worldId' | 'order' | 'prerequisiteIds' | 'version'>;
export type LearningWorld = {
  id: string;
  title: string;
  district: string;
  brief: string;
  lessons: readonly Lesson[];
  milestoneId: string;
};

const solo = { equipment: [], partner: false };
const racket = { equipment: ['Racket'], partner: false };
const withShuttle = { equipment: ['Racket', 'Shuttle'], partner: false };
const paired = { ...withShuttle, partner: true };
const noCheck = ['review'] as const;
const checked = ['review', 'knowledge'] as const;

const foundations: LessonDraft[] = [
  {
    id: 'welcome', title: 'Welcome to badminton', type: 'Learn', objective: 'Get to know the rally and what you’ll learn on your first court.',
    minutes: 2, ...solo,
    content: { criteria: noCheck, blocks: [
      { title: 'One shuttle, two sides', body: 'Badminton is played over a net. A rally starts with a serve. Players take turns sending the shuttle back before it lands.' },
      { title: 'Your first goal', body: 'Start with control. Learn what the lines mean, how the racket feels in your hand, and how to get ready for the next shot.',
        visual: 'court', tip: 'Pick a clear space and put spare shuttles or bags away from the area where you’ll move.' },
    ] },
  },
  {
    id: 'racket', title: 'Meet your racket', type: 'Learn', objective: 'Identify the handle, shaft, string bed and shuttle.',
    minutes: 2, ...racket,
    content: { criteria: checked, blocks: [
      { title: 'From handle to head', body: 'Your hand holds the grip on the handle. The shaft connects it to the head. The strings in the head contact the shuttle.',
        visual: 'grip' },
      { title: 'Find the shuttle’s base', body: 'The rounded base is the part you strike. The skirt trails the base through the air.',
        tip: 'Check that the racket grip feels secure and the practice area is clear before swinging.' },
    ], questions: [
      { question: 'Which part of the racket contacts the shuttle?', options: ['The handle', 'The string bed', 'The shaft'], correct: 1, explanation: 'The string bed sits inside the racket head.' },
    ] },
  },
  {
    id: 'court-lines', title: 'Read the court lines', type: 'Game IQ', objective: 'Recognise the singles sidelines and what happens when a shuttle lands on a boundary.',
    minutes: 3, ...solo,
    content: { criteria: checked, blocks: [
      { title: 'Inside lines for singles', body: 'Singles uses the narrower sidelines. Doubles uses the wider outer sidelines. Service boundaries have additional rules.',
        visual: 'court' },
      { title: 'The line belongs to the court', body: 'When a shuttle lands on a boundary line that applies to the rally, it is in. Use the same rule for either side of the net.' },
    ], questions: [
      { question: 'During a singles rally, which sidelines apply?', options: ['The narrower pair', 'The wider pair', 'Both pairs'], correct: 0, explanation: 'Singles uses the narrower court.' },
      { question: 'A shuttle lands on an applicable boundary line. What is the call?', options: ['Out', 'Play it again', 'In'], correct: 2, explanation: 'A boundary line is part of the area it defines.' },
    ] },
  },
  {
    id: 'grips', title: 'Try two basic grips', type: 'Demonstration', objective: 'Explore the basic V-grip and thumb grip with small, relaxed changes.',
    minutes: 3, ...racket,
    content: { criteria: checked, blocks: [
      { title: 'Find the V', body: 'Hold the racket as though you are shaking hands with the handle. Look for a V between your thumb and index finger along the handle.',
        visual: 'grip', tip: 'Keep your fingers relaxed enough to adjust the handle.' },
      { title: 'Use the thumb for a front backhand', body: 'For a basic backhand in front of your body, place the thumb along the back face of the grip. Slowly return to the V-grip before repeating.' },
    ], questions: [
      { question: 'What helps you switch grips comfortably?', options: ['Squeezing as hard as possible', 'Keeping the fingers relaxed'], correct: 1, explanation: 'Relaxed fingers let the handle turn in your hand.' },
    ] },
  },
  {
    id: 'first-shadow', title: 'Ready, move, recover', type: 'Shadow practice', objective: 'Follow four gentle front-court cues and reset at centre after each one.',
    minutes: 3, equipment: ['Clear floor space', 'Court shoes'], partner: false,
    content: { criteria: ['review', 'app-timed'], blocks: [
      { title: 'Get ready to move', body: 'Warm up with a little easy walking and gentle side steps. Stand with your feet comfortably apart, soften your knees, and look ahead.',
        visual: 'stance', tip: 'Use a clear, dry floor. Walk the pattern first and stop if you feel discomfort.' },
      { title: 'Start at centre', body: 'On each cue, take a short controlled step toward the named front corner. Mime a small net shot and return to centre during the recovery cue.',
        visual: 'court', tip: 'Keep the step short enough to return under control. A racket is optional for this drill.' },
    ], exercise: {
      instruction: 'Four app-timed repetitions. Walk the first one and make the motion small enough to stop comfortably.',
      plan: { level: 'L0', players: [1, 2], opponents: [5, 6], shots: ['Net Shot'], reps: 4, active: 5, rest: 4, ready: 5 },
    } },
  },
  {
    id: 'shuttle-control', title: 'Find a soft touch', type: 'Racket drill', objective: 'Try low taps with a shuttle and find a height you can control.',
    minutes: 3, ...withShuttle,
    content: { criteria: ['review', 'self-report'], blocks: [
      { title: 'Use a small swing', body: 'In clear space, hold the shuttle out in front. Drop it gently toward the racket and try a small upward tap.',
        tip: 'Keep each tap low. Reset after a missed tap instead of reaching or chasing it.' },
      { title: 'Repeat and notice', body: 'Try three short sets of comfortable taps. Pause between them and notice whether the shuttle is easier to follow at a lower height.' },
    ], exercise: { instruction: 'Try this drill at your own pace. When you finish, confirm that you tried it.' } },
  },
  {
    id: 'foundation-challenge', title: 'Foundation challenge', type: 'Challenge', objective: 'Connect the court, grip and ready-position ideas you just learned.',
    minutes: 3, ...solo,
    content: { criteria: checked, blocks: [
      { title: 'Put the basics together', body: 'Picture walking onto court. Find the singles sidelines, start with a relaxed grip, and reset at centre during the shadow drill.',
        visual: 'court' },
    ], questions: [
      { question: 'What should you do after a front-court shadow cue?', options: ['Wait by the net', 'Recover to base', 'Run to the far baseline'], correct: 1, explanation: 'Recovery gets you ready to respond to the next cue.' },
      { question: 'Which grip cue helps you prepare for the next shot?', options: ['Keep enough relaxation to adjust', 'Lock the wrist and squeeze'], correct: 0, explanation: 'Keep enough freedom in the fingers to adjust your grip.' },
    ] },
  },
];

function planned(id: string, title: string, type: LessonType, objective: string, minutes: number, kit: Pick<LessonDraft, 'equipment' | 'partner'> = solo): LessonDraft {
  return { id, title, type, objective, minutes, ...kit };
}

const worldData: readonly [string, string, string, string, readonly LessonDraft[]][] = [
  ['first-step', 'The First Step', 'FOUNDATION COURT', 'Meet the game, find your grip, and take your first guided steps.', foundations],
  ['footing', 'Find Your Footing', 'MOVEMENT ACADEMY', 'Learn to get to the shuttle and recover for the next shot.', [
    { id: 'split-intro', title: 'Find your split-step', type: 'Demonstration', minutes: 3, ...solo,
      objective: 'Learn what a small preparatory landing does before your first step.',
      content: { criteria: checked, blocks: [
        { title: 'A small landing', body: 'A split-step is a small preparation movement around the time your opponent hits. Land with soft knees and be ready to push toward the shuttle.',
          visual: 'split', tip: 'Think “small and quiet”. Practise slowly before adding a directional step.' },
      ], questions: [
        { question: 'What is the aim of the split-step?', options: ['Jump as high as possible', 'Be ready to push in the next direction'], correct: 1, explanation: 'Its purpose is to prepare for the next movement.' },
      ] } },
    planned('chasse', 'Chasse steps and lunges', 'Demonstration', 'Explore controlled sideways steps and front-court lunges.', 5),
    planned('six-directions', 'Six directions and recovery', 'Shadow practice', 'Link movement to each corner with a return to base.', 5),
    planned('footing-challenge', 'Footwork challenge', 'Challenge', 'Put movement and recovery together.', 5),
  ]],
  ['shots', 'Master Your Shots', 'TECHNIQUE PAVILION', 'Explore the difference between shuttle height, depth and pace.', [
    planned('serves-net', 'Serves and net shots', 'Racket drill', 'Start a rally and practise close to the net.', 5, withShuttle),
    planned('lift-clear-drop', 'Lifts, clears and drops', 'Demonstration', 'Compare ways to send the shuttle short or deep.', 5, racket),
    planned('drives-smashes', 'Drives and smashes', 'Demonstration', 'Recognise flat and downward attack trajectories.', 5, racket),
    planned('shots-challenge', 'Shot-selection challenge', 'Challenge', 'Choose a shot for a particular court situation.', 5),
  ]],
  ['court', 'Own the Court', 'COMBINATION COMPLEX', 'Connect court movement with shot preparation.', [
    planned('front-back', 'Front-to-back combinations', 'Shadow practice', 'Prepare for alternating front- and rear-court cues.', 5),
    planned('side-to-side', 'Side-to-side and return', 'Shadow practice', 'Link changes of direction with a return to base.', 5),
    planned('court-challenge', 'Movement and shot challenge', 'Challenge', 'Combine planned and reactive court movement.', 5),
  ]],
  ['intelligence', 'Game Intelligence', 'TACTICS CENTRE', 'Read the court and decide what to do with the next shuttle.', [
    planned('scoring', 'Rules and scoring', 'Game IQ', 'Understand the rules that shape a match.', 4),
    planned('positioning', 'Singles and doubles positioning', 'Game IQ', 'Consider different ways to cover the court.', 5),
    planned('game-challenge', 'Tactical scenarios', 'Challenge', 'Choose a response to different attacking and defensive situations.', 5),
  ]],
  ['arena', 'The Championship Arena', 'MATCH ARENA', 'Build a match routine and reflect on what to practise next.', [
    planned('partner-rallies', 'Build a rally together', 'Partner drill', 'Agree a target and work on a cooperative rally.', 6, paired),
    planned('match-prep', 'Prepare and reflect', 'Revision', 'Revisit your practice routine and identify a next step.', 5),
    planned('final-challenge', 'Final learning challenge', 'Challenge', 'Apply what you learned in a practice match with a partner.', 8, paired),
  ]],
];

export const worlds: readonly LearningWorld[] = worldData.map(([id, title, district, brief, drafts], index) => ({
  id, title, district, brief, milestoneId: drafts[drafts.length - 1].id,
  lessons: drafts.map((draft, order) => ({
    ...draft, worldId: id, order: order + 1, version: 1,
    prerequisiteIds: draft.type === 'Challenge' ? drafts.slice(0, order).map(({ id }) => id)
      : order ? [drafts[order - 1].id]
        : index ? [worldData[index - 1][4].at(-1)!.id] : [],
  })),
}));

export const lessons = worlds.flatMap((world) => world.lessons);
export const lessonById = Object.fromEntries(lessons.map((lesson) => [lesson.id, lesson]));

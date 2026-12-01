import type { ExerciseLibEntry, MuscleGroup } from '../types.ts';

export const LIB: Record<MuscleGroup, string> = {
  Chest:
    'Bench Press,Incline Bench Press,Decline Bench Press,Dumbbell Press,Incline Dumbbell Press,Chest Fly,Cable Crossover,Push-up,Chest Dip,Pec Deck',
  Back:
    'Deadlift,Pull-up,Chin-up,Lat Pulldown,Barbell Row,Seated Cable Row,Dumbbell Row,T-Bar Row,Face Pull,Back Extension,Rack Pull',
  Shoulders:
    'Overhead Press,Dumbbell Shoulder Press,Arnold Press,Lateral Raise,Front Raise,Rear Delt Fly,Upright Row',
  Trapezius: 'Shrug,Dumbbell Shrug,Cable Shrug,Barbell Shrug,Farmer Walk',
  Biceps:
    'Barbell Curl,Dumbbell Curl,Hammer Curl,Preacher Curl,Cable Curl,Concentration Curl,Incline Curl',
  Triceps:
    'Triceps Pushdown,Skull Crusher,Overhead Triceps Extension,Close-grip Bench Press,Dip,Triceps Kickback',
  Forearms:
    'Cable Wrist Flexion,Cable Wrist Extension,Dumbbell Supination/Pronation,Wrist Curl,Reverse Wrist Curl,Reverse Curl,Wrist Roller',
  Quads:
    'Squat,Front Squat,Leg Press,Lunge,Bulgarian Split Squat,Leg Extension,Goblet Squat,Hack Squat',
  Hamstrings: 'Romanian Deadlift,Leg Curl,Good Morning,Nordic Curl,Stiff-leg Deadlift',
  Glutes: 'Hip Thrust,Glute Bridge,Cable Kickback,Step-up,Sumo Deadlift',
  Calves: 'Standing Calf Raise,Seated Calf Raise,Donkey Calf Raise',
  Abs: 'Plank,Crunch,Hanging Leg Raise,Cable Crunch,Russian Twist,Ab Wheel,Sit-up',
};

const LIB_ORDER: readonly MuscleGroup[] = [
  'Chest',
  'Back',
  'Shoulders',
  'Trapezius',
  'Biceps',
  'Triceps',
  'Forearms',
  'Quads',
  'Hamstrings',
  'Glutes',
  'Calves',
  'Abs',
];

export const LIBL: readonly ExerciseLibEntry[] = LIB_ORDER.flatMap((group) =>
  LIB[group].split(',').map((name): ExerciseLibEntry => [name, group]),
);

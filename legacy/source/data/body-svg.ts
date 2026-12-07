import type { BodyRegion, BodyShape, MuscleGroup } from '../types.ts';

export const REGS: Record<MuscleGroup, readonly BodyRegion[]> = {
  Chest: ['chest'],
  Back: ['back'],
  Trapezius: ['traps'],
  Shoulders: ['shoulders'],
  Biceps: ['biceps'],
  Triceps: ['triceps'],
  Forearms: ['forearms'],
  Quads: ['quads'],
  Hamstrings: ['hams'],
  Glutes: ['glutes'],
  Calves: ['calves'],
  Abs: ['abs'],
};

export const R2G: Record<BodyRegion, MuscleGroup> = {
  chest: 'Chest',
  back: 'Back',
  traps: 'Trapezius',
  shoulders: 'Shoulders',
  biceps: 'Biceps',
  triceps: 'Triceps',
  forearms: 'Forearms',
  quads: 'Quads',
  hams: 'Hamstrings',
  glutes: 'Glutes',
  calves: 'Calves',
  abs: 'Abs',
};

const mir = (d: string): string =>
  d.replace(/(-?[\d.]+) (-?[\d.]+)/g, (_m, x: string, y: string) => {
    return `${Math.round((100 - Number(x)) * 10) / 10} ${y}`;
  });

const MD2 = (d: string): readonly [string, string] => [
  `path d='${d}'`,
  `path d='${mir(d)}'`,
];

const MP2 = (id: BodyRegion, d: string): readonly BodyShape[] =>
  MD2(d).map((s): BodyShape => [id, s]);

export const NEU: readonly string[] = [
  `path d='M43 10 Q43 2 50 2 Q57 2 57 10 Q57.5 17 54 20.5 Q50 22.5 46 20.5 Q42.5 17 43 10Z'`,
  `path d='M44 19 L56 19 L59 31 L41 31Z'`,
  `path d='M24 38 Q36 29 50 30 Q64 29 76 38 Q77 56 68 70 Q64 82 62 96 L38 96 Q36 82 32 70 Q23 56 24 38Z'`,
  ...MD2('M25 40 Q12 42 10 58 L9 78 Q10 83 16 83 L24 82 Q28 66 31 50Z'),
  ...MD2('M10 80 Q6 94 6 108 Q8 112 13 111 L21 110 Q24 96 25 82Z'),
  ...MD2('M6 108 Q5 116 7 121 Q11 124 15 121 Q18 116 20 110Z'),
  `path d='M35 94 L65 94 Q69 104 63 111 L37 111 Q31 104 35 94Z'`,
  ...MD2('M35 104 Q28 124 31 146 Q33 152 36 155 Q32 172 36 190 L47 190 Q50 172 47 155 Q51 132 50 104Z'),
  ...MD2('M36 189 Q32 193 34 195 L48 195 Q49 191 47 189Z'),
];

export const FR: readonly BodyShape[] = [
  ...MP2('traps', 'M45 20 Q37 25 27 33 L24 38 Q38 37 47 29Z'),
  ...MP2('shoulders', 'M26 38 Q13 38 10 50 Q8 62 14 68 Q21 66 27 56 Q31 46 26 38Z'),
  ...MP2('chest', 'M28 44 Q38 38 49.5 44 L49.5 66 Q40 72 31 66 Q23 56 28 44Z'),
  ...MP2('biceps', 'M13 62 Q20 58 26 64 L25 80 Q20 85 14 82 Q10 72 13 62Z'),
  ...MP2('abs', 'M31 64 Q38 74 41 94 L38 98 Q33 86 30 70Z'),
  ...[66, 76, 86].flatMap((y): readonly BodyShape[] => [
    ['abs', `rect x='42.3' y='${y}' width='7.2' height='9' rx='2.8'`],
    ['abs', `rect x='50.5' y='${y}' width='7.2' height='9' rx='2.8'`],
  ]),
  ...MP2('quads', 'M35 106 Q27 126 31 148 Q36 156 44 150 Q47 130 44 110Z'),
  ...MP2('quads', 'M44 116 Q50 124 49 146 Q46 152 42 148 Q43 130 44 116Z'),
  ...MP2('forearms', 'M11 84 Q6 96 7 108 Q10 111 14 110 L21 109 Q24 98 25 86 Q18 88 11 84Z'),
  ...MP2('calves', 'M36 158 Q33 174 36 190 Q41 192 46 190 Q49 174 47 158 Q42 154 36 158Z'),
];

export const BK: readonly BodyShape[] = [
  ...MP2('back', 'M25 48 Q20 68 34 92 L49.6 92 L49.6 76 Q36 68 30 52Z'),
  ...MP2('back', 'M31 42 Q42 46 49.6 56 L49.6 76 Q38 66 31 52Z'),
  ...MP2('back', 'M42 80 L49.6 80 L49.6 100 Q44 102 40 96Z'),
  ...MP2('traps', 'M50 20 Q38 26 28 35 Q29 52 40 62 L50 76Z'),
  ...MP2('shoulders', 'M26 38 Q13 38 10 50 Q8 62 14 68 Q21 66 27 56 Q31 46 26 38Z'),
  ...MP2('triceps', 'M13 58 Q21 55 26 62 L25 80 Q20 85 14 82 Q10 70 13 58Z'),
  ...MP2('glutes', 'M35 96 Q43 92 49.6 98 L49.6 118 Q41 124 34 116 Q31 104 35 96Z'),
  ...MP2('hams', 'M34 120 Q31 138 34 154 Q40 158 47 154 Q50 138 49.6 122 Q41 126 34 120Z'),
  ...MP2('calves', 'M35 158 Q30 172 35 184 Q40 190 46 184 Q50 172 47 158 Q41 154 35 158Z'),
  ...MP2('forearms', 'M11 84 Q6 96 7 108 Q10 111 14 110 L21 109 Q24 98 25 86 Q18 88 11 84Z'),
  ...MP2('calves', 'M37 184 Q38 192 41 194 Q45 192 45 184Z'),
];

export type MuscleGroup =
  | 'Chest'
  | 'Back'
  | 'Trapezius'
  | 'Shoulders'
  | 'Biceps'
  | 'Triceps'
  | 'Forearms'
  | 'Abs'
  | 'Quads'
  | 'Hamstrings'
  | 'Glutes'
  | 'Calves';

export type ParentCategory = 'Upper body' | 'Core' | 'Legs';

export type BodyRegion =
  | 'chest'
  | 'back'
  | 'traps'
  | 'shoulders'
  | 'biceps'
  | 'triceps'
  | 'forearms'
  | 'quads'
  | 'hams'
  | 'glutes'
  | 'calves'
  | 'abs';

export type WeightUnit = 'kg' | 'lb';
export type ThemeMode = 'auto' | 'light' | 'dark';
export type BiologicalSex = 'm' | 'f';
export type LiftMetricKey = 'top' | 'vol' | 'orm';
export type BodyMetricKey = 'bw' | 'waist' | 'chest' | 'arm';
export type NavTab = 'today' | 'lifts' | 'body' | 'more';
export type MapView = 'F' | 'B';
export type MapMode = 'vol' | 'rec';

export interface WorkoutLog {
  d: string;
  w: number;
  r: number;
  wu?: 1;
  rpe?: number;
  note?: string;
}

export interface ExerciseData {
  g: string;
  logs: WorkoutLog[];
}

export interface PlanDay {
  t: string;
  x: string[];
}

export interface BodyEntry {
  d: string;
  bw?: number;
  waist?: number;
  chest?: number;
  arm?: number;
}

export interface WorkoutSession {
  d: string;
  start: number;
  end?: number;
}

export interface AppState {
  ex: Record<string, ExerciseData>;
  plan: Record<number, PlanDay>;
  body: BodyEntry[];
  unit: WeightUnit;
  rest: number;
  theme: ThemeMode;
  sex?: BiologicalSex;
  name?: string;
  ws?: WorkoutSession;
}

export interface AggPoint {
  d: string;
  top: number;
  vol: number;
  orm: number;
}

export interface EditTarget {
  n: string;
  i: number;
}

export interface ParsedQuickLog {
  query: string;
  weight: number;
  reps: number;
  sets: number;
}

export type ExerciseLibEntry = readonly [name: string, group: MuscleGroup];
export type BodyShape = readonly [region: BodyRegion, svgTag: string];
export type QuoteEntry = readonly [quote: string, author: string];

export type StrengthLiftKey = 'bench' | 'squat' | 'dl' | 'ohp';
export type StrengthTableRow = readonly [
  bwKg: number,
  beginner: number,
  novice: number,
  intermediate: number,
  advanced: number,
  elite: number,
];
export type StrengthLevel5 = readonly [number, number, number, number, number];
export type DotsCoefficients = readonly [number, number, number, number, number];
export type StrengthTables = Record<
  StrengthLiftKey,
  Record<BiologicalSex, readonly StrengthTableRow[]>
>;
export type StrengthLiftMeta = readonly [
  key: StrengthLiftKey,
  label: string,
  exerciseName: string,
];

/** Structural Chart.js interface matching CDN Chart.js v4.4.1 without requiring `any`. */
export type ChartType = 'line' | 'bar';

export interface ChartTooltipContext {
  parsed: {
    y: number | null;
  };
}

export interface ChartConfiguration {
  type: ChartType;
  data: {
    labels: string[];
    datasets: Array<{
      data: number[];
      borderColor: string;
      backgroundColor: string | CanvasGradient;
      fill: boolean;
      tension: number;
      borderWidth: number;
      pointRadius: number;
      pointHoverRadius: number;
      pointBackgroundColor: string;
      pointBorderColor: string;
      borderRadius: number;
    }>;
  };
  options: {
    responsive: boolean;
    maintainAspectRatio: boolean;
    plugins: {
      legend: {
        display: boolean;
      };
      tooltip: {
        displayColors: boolean;
        callbacks: {
          label: (ctx: ChartTooltipContext) => string;
        };
      };
    };
    scales: {
      x: {
        ticks: {
          color: string;
          maxTicksLimit: number;
          maxRotation: number;
        };
        grid: {
          display: boolean;
        };
        border: {
          display: boolean;
        };
      };
      y: {
        beginAtZero: boolean;
        ticks: {
          color: string;
          maxTicksLimit: number;
        };
        grid: {
          color: string;
        };
        border: {
          display: boolean;
        };
      };
    };
  };
}

export interface ChartInstance {
  destroy(): void;
}

export interface ChartConstructor {
  new (context: CanvasRenderingContext2D, config: ChartConfiguration): ChartInstance;
  defaults: {
    animation: {
      duration: number;
      easing: string;
    };
  };
}

/** SpeechRecognition minimal structural types for browser voice input. */
export interface SpeechRecognitionResultAlternative {
  readonly transcript: string;
}

export interface SpeechRecognitionResult {
  readonly [index: number]: SpeechRecognitionResultAlternative | undefined;
}

export interface SpeechRecognitionResultList {
  readonly [index: number]: SpeechRecognitionResult | undefined;
}

export interface SpeechRecognitionEventLike {
  readonly results: SpeechRecognitionResultList;
}

export interface SpeechRecognitionInstance {
  lang: string;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: (() => void) | null;
  start(): void;
}

export type SpeechRecognitionConstructor = new () => SpeechRecognitionInstance;

declare global {
  interface Window {
    Chart?: ChartConstructor;
    SpeechRecognition?: SpeechRecognitionConstructor;
    webkitSpeechRecognition?: SpeechRecognitionConstructor;
    webkitAudioContext?: typeof AudioContext;
  }
}

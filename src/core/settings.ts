import type { CircuitConfig, Exercise, RoundsConfig } from './workout';

export type SoundStyle = 'gong' | 'horn' | 'beep';
export type Mode = 'rounds' | 'circuit';

export interface Settings {
  mode: Mode;
  rounds: RoundsConfig;
  circuit: CircuitConfig;
  /** Segundos finais em que o aviso toca; 0 desliga. */
  warning: number;
  sound: SoundStyle;
  /** Atraso do som na TV, em ms. */
  soundDelay: number;
}

export interface Range {
  min: number;
  max: number;
  step: number;
}

export const RANGES = {
  prep: { min: 0, max: 60, step: 5 },
  rounds: { min: 1, max: 60, step: 1 },
  work: { min: 5, max: 3600, step: 5 },
  rest: { min: 0, max: 600, step: 5 },
  sets: { min: 1, max: 20, step: 1 },
  laps: { min: 1, max: 20, step: 1 },
  soundDelay: { min: -500, max: 1000, step: 25 },
} satisfies Record<string, Range>;

export const WARNINGS = [0, 10, 30];
export const SOUNDS: { id: SoundStyle; name: string }[] = [
  { id: 'gong', name: 'Gongo' },
  { id: 'horn', name: 'Buzina' },
  { id: 'beep', name: 'Bipe' },
];
export const MAX_EXERCISES = 30;
export const MAX_NAME = 24;

const rounds = (count: number, work: number, rest: number): RoundsConfig => ({
  kind: 'rounds', prep: 10, rounds: count, work, rest,
});

export const PRESETS: { name: string; config: RoundsConfig }[] = [
  { name: 'Luta 3 × 3:00', config: rounds(3, 180, 60) },
  { name: 'Kumite 3 × 2:00', config: rounds(3, 120, 30) },
  { name: 'Tabata', config: rounds(8, 20, 10) },
  { name: 'EMOM 10 min', config: rounds(10, 60, 0) },
  { name: 'AMRAP 12 min', config: rounds(1, 720, 0) },
];

export const DEFAULTS: Settings = {
  mode: 'rounds',
  rounds: rounds(3, 180, 60),
  circuit: {
    kind: 'circuit',
    prep: 10,
    laps: 2,
    exercises: [
      { name: 'Polichinelo', work: 40, rest: 20, sets: 1 },
      { name: 'Flexão', work: 30, rest: 20, sets: 2 },
      { name: 'Agachamento', work: 40, rest: 20, sets: 2 },
      { name: 'Prancha', work: 45, rest: 30, sets: 1 },
    ],
  },
  warning: 10,
  sound: 'gong',
  soundDelay: 0,
};

type Raw = Record<string, unknown>;
const asObject = (value: unknown): Raw =>
  typeof value === 'object' && value !== null && !Array.isArray(value) ? (value as Raw) : {};

const inRange = (value: unknown, { min, max }: Range, fallback: number): number =>
  Number.isInteger(value) && (value as number) >= min && (value as number) <= max ? (value as number) : fallback;

const oneOf = <T>(value: unknown, options: readonly T[], fallback: T): T =>
  options.includes(value as T) ? (value as T) : fallback;

export const NEW_EXERCISE: Exercise = { name: '', work: 30, rest: 15, sets: 1 };

function parseExercises(value: unknown): Exercise[] {
  if (!Array.isArray(value)) return [];
  return value
    .map(asObject)
    .filter((raw) => typeof raw.name === 'string')
    .slice(0, MAX_EXERCISES)
    .map((raw) => ({
      name: (raw.name as string).slice(0, MAX_NAME),
      work: inRange(raw.work, RANGES.work, NEW_EXERCISE.work),
      rest: inRange(raw.rest, RANGES.rest, NEW_EXERCISE.rest),
      sets: inRange(raw.sets, RANGES.sets, NEW_EXERCISE.sets),
    }));
}

/** Lê os ajustes salvos. Cada campo inválido volta ao padrão sem afetar os outros. */
export function parseSettings(text: string | null): Settings {
  let raw: Raw = {};
  try {
    raw = asObject(JSON.parse(text ?? 'null'));
  } catch {
    // Texto corrompido: segue com os padrões.
  }
  const r = asObject(raw.rounds);
  const c = asObject(raw.circuit);
  const base = structuredClone(DEFAULTS);
  const exercises = parseExercises(c.exercises);
  return {
    mode: oneOf(raw.mode, ['rounds', 'circuit'] as const, base.mode),
    rounds: {
      kind: 'rounds',
      prep: inRange(r.prep, RANGES.prep, base.rounds.prep),
      rounds: inRange(r.rounds, RANGES.rounds, base.rounds.rounds),
      work: inRange(r.work, RANGES.work, base.rounds.work),
      rest: inRange(r.rest, RANGES.rest, base.rounds.rest),
    },
    circuit: {
      kind: 'circuit',
      prep: inRange(c.prep, RANGES.prep, base.circuit.prep),
      laps: inRange(c.laps, RANGES.laps, base.circuit.laps),
      exercises: exercises.length ? exercises : base.circuit.exercises,
    },
    warning: oneOf(raw.warning, WARNINGS, base.warning),
    sound: oneOf(raw.sound, SOUNDS.map((s) => s.id), base.sound),
    soundDelay: inRange(raw.soundDelay, RANGES.soundDelay, base.soundDelay),
  };
}

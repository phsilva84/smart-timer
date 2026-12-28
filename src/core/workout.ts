export type Phase = 'prep' | 'work' | 'rest';

/** Tempos em segundos. */
export interface RoundsConfig {
  kind: 'rounds';
  prep: number;
  rounds: number;
  work: number;
  rest: number;
}

export interface Exercise {
  name: string;
  work: number;
  rest: number;
  sets: number;
}

export interface CircuitConfig {
  kind: 'circuit';
  prep: number;
  laps: number;
  exercises: Exercise[];
}

export type WorkoutConfig = RoundsConfig | CircuitConfig;

/** Um trecho contínuo do treino. `start` e `end` são ms desde o início. */
export interface Segment {
  phase: Phase;
  label: string;
  /** Série do exercício, quando há mais de uma. */
  detail: string;
  /** No descanso e na preparação, a posição é a da atividade que vem a seguir. */
  current: number;
  total: number;
  next: string;
  start: number;
  end: number;
}

interface Block {
  label: string;
  /** Nome usado quando o bloco é anunciado como o próximo. */
  announce: string;
  detail: string;
  work: number;
  rest: number;
}

function toBlocks(config: WorkoutConfig): Block[] {
  if (config.kind === 'rounds') {
    return Array.from({ length: config.rounds }, (_, i) => ({
      label: 'Round',
      announce: `Round ${i + 1}`,
      detail: '',
      work: config.work,
      rest: config.rest,
    }));
  }
  const lap = config.exercises.flatMap((exercise, i) => {
    const name = exercise.name.trim() || `Exercício ${i + 1}`;
    return Array.from({ length: exercise.sets }, (_, set) => ({
      label: name,
      announce: name,
      detail: exercise.sets > 1 ? `Série ${set + 1}/${exercise.sets}` : '',
      work: exercise.work,
      rest: exercise.rest,
    }));
  });
  return Array.from({ length: config.laps }, () => lap).flat();
}

/** Calcula a linha do tempo inteira do treino, sem trechos vazios. */
export function buildSegments(config: WorkoutConfig): Segment[] {
  const blocks = toBlocks(config);
  const total = blocks.length;
  const segments: Segment[] = [];
  let time = 0;

  const add = (seconds: number, segment: Omit<Segment, 'start' | 'end' | 'total'>) => {
    if (seconds <= 0) return;
    const start = time;
    time += seconds * 1000;
    segments.push({ ...segment, total, start, end: time });
  };

  const first = blocks[0];
  if (!first) return [];
  add(config.prep, { phase: 'prep', label: 'Prepare', detail: first.detail, current: 1, next: first.announce });

  blocks.forEach((block, i) => {
    const following = blocks[i + 1];
    const next = following?.announce ?? 'Fim';
    add(block.work, { phase: 'work', label: block.label, detail: block.detail, current: i + 1, next });
    if (following) {
      add(block.rest, { phase: 'rest', label: 'Descanso', detail: following.detail, current: i + 2, next });
    }
  });
  return segments;
}

export const durationMs = (segments: readonly Segment[]): number => segments.at(-1)?.end ?? 0;

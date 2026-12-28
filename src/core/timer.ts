import { durationMs, type Phase, type Segment } from './workout';

export type TimerState = 'idle' | 'running' | 'paused' | 'finished';

export interface Snapshot {
  state: TimerState;
  phase: Phase;
  label: string;
  detail: string;
  current: number;
  total: number;
  next: string;
  clockMs: number;
  /** Fração que falta do trecho, de 1 a 0. */
  remaining: number;
}

/** Até aqui, "voltar" vai ao trecho anterior em vez de recomeçar o atual. */
const RESTART_AFTER_MS = 2000;

/**
 * Relógio do treino. Guarda só o instante de início e calcula o resto a partir
 * do `now` recebido, então atualizações atrasadas não acumulam erro.
 */
export class WorkoutTimer {
  private state: TimerState = 'idle';
  private startedAt = 0;
  private heldAt = 0;
  private readonly total: number;

  constructor(private readonly segments: readonly Segment[]) {
    if (!segments.length) throw new Error('O treino precisa de pelo menos um trecho');
    this.total = durationMs(segments);
  }

  elapsed(now: number): number {
    const raw = this.state === 'running' ? now - this.startedAt : this.heldAt;
    return Math.min(raw, this.total);
  }

  start(now: number): void {
    if (this.state !== 'idle' && this.state !== 'paused') return;
    this.startedAt = now - this.heldAt;
    this.state = 'running';
  }

  pause(now: number): void {
    if (this.state !== 'running') return;
    this.heldAt = this.elapsed(now);
    this.state = 'paused';
  }

  next(now: number): void {
    this.seek(this.segmentAt(this.elapsed(now))?.end ?? this.total, now);
  }

  previous(now: number): void {
    const elapsed = this.elapsed(now);
    const index = this.segments.findIndex((s) => elapsed < s.end);
    const segment = this.segments[index];
    if (!segment) return;
    const target = elapsed - segment.start < RESTART_AFTER_MS ? this.segments[index - 1] : segment;
    this.seek((target ?? segment).start, now);
  }

  snapshot(now: number): Snapshot {
    const elapsed = this.elapsed(now);
    const segment = this.segmentAt(elapsed);
    if (!segment) {
      this.state = 'finished';
      this.heldAt = this.total;
      const last = this.segments.at(-1)!;
      return {
        state: 'finished', phase: last.phase, label: 'Fim', detail: '', next: '',
        current: last.current, total: last.total, clockMs: 0, remaining: 0,
      };
    }
    const { phase, label, detail, current, total, next } = segment;
    const clockMs = segment.end - elapsed;
    return {
      state: this.state, phase, label, detail, current, total, next,
      clockMs, remaining: clockMs / (segment.end - segment.start),
    };
  }

  private seek(elapsed: number, now: number): void {
    if (this.state === 'finished') return;
    this.heldAt = elapsed;
    this.startedAt = now - elapsed;
  }

  private segmentAt(elapsed: number): Segment | undefined {
    return this.segments.find((s) => elapsed < s.end);
  }
}

import type { Segment } from './workout';

export type CueKind = 'countdown' | 'start' | 'warning' | 'end' | 'finish';

export interface Cue {
  /** ms desde o início do treino. */
  at: number;
  kind: CueKind;
}

export interface DueCue {
  kind: CueKind;
  inMs: number;
}

const COUNTDOWN = [3, 2, 1];
/** Um som mais atrasado que isso confunde mais do que ajuda. */
const MAX_LATE_MS = 200;

/** `warningSeconds` igual a 0 desliga o aviso final. */
export function buildCues(segments: readonly Segment[], warningSeconds: number): Cue[] {
  const cues: Cue[] = [];
  segments.forEach((segment, i) => {
    const length = segment.end - segment.start;
    if (segment.phase === 'work') {
      cues.push({ at: segment.start, kind: 'start' });
      if (warningSeconds > 0 && length > warningSeconds * 1000) {
        cues.push({ at: segment.end - warningSeconds * 1000, kind: 'warning' });
      }
    }
    for (const n of COUNTDOWN) {
      if (length > n * 1000) cues.push({ at: segment.end - n * 1000, kind: 'countdown' });
    }
    const following = segments[i + 1];
    if (!following) cues.push({ at: segment.end, kind: 'finish' });
    else if (following.phase === 'rest') cues.push({ at: segment.end, kind: 'end' });
  });
  return cues;
}

/** Entrega os sons pouco antes da hora, para serem agendados no relógio do áudio. */
export class CueQueue {
  private index = 0;

  /** `delayMs` é o atraso do som na TV: cada som sai com essa antecedência. */
  constructor(
    private readonly cues: readonly Cue[],
    private readonly delayMs = 0,
  ) {}

  take(elapsed: number, lookaheadMs: number): DueCue[] {
    const due: DueCue[] = [];
    for (; this.index < this.cues.length; this.index++) {
      const cue = this.cues[this.index]!;
      const inMs = cue.at - this.delayMs - elapsed;
      if (inMs >= lookaheadMs) break;
      if (elapsed - cue.at - Math.max(0, -this.delayMs) > MAX_LATE_MS) continue;
      due.push({ kind: cue.kind, inMs: Math.max(0, inMs) });
    }
    return due;
  }

  /** Reposiciona a fila: volta a valer tudo o que ainda não passou. */
  seek(elapsed: number): void {
    const i = this.cues.findIndex((cue) => cue.at >= elapsed);
    this.index = i === -1 ? this.cues.length : i;
  }
}

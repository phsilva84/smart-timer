import type { CueKind } from '../core/cues';
import type { SoundStyle } from '../core/settings';

interface Tone {
  frequency: number;
  gain: number;
  /** Duração em segundos. */
  length: number;
  type?: OscillatorType;
  /** Mantém o volume até o fim, em vez de ir sumindo. */
  sustain?: boolean;
  delay?: number;
}

const GONG: Tone[] = [
  { frequency: 392, gain: 0.5, length: 2.6 },
  { frequency: 580, gain: 0.3, length: 2.1 },
  { frequency: 792, gain: 0.34, length: 1.7 },
  { frequency: 1074, gain: 0.24, length: 1.2 },
  { frequency: 1474, gain: 0.2, length: 0.8 },
  { frequency: 2117, gain: 0.14, length: 0.35 },
];
const HORN: Tone[] = [233, 294, 349].map((frequency) => ({
  frequency, gain: 0.22, length: 0.45, type: 'sawtooth', sustain: true,
}));
const BEEP: Tone[] = [{ frequency: 1320, gain: 0.5, length: 0.35, type: 'triangle', sustain: true }];

const STYLES: Record<SoundStyle, { tones: Tone[]; gap: number }> = {
  gong: { tones: GONG, gap: 0.38 },
  horn: { tones: HORN, gap: 0.6 },
  beep: { tones: BEEP, gap: 0.45 },
};

const repeat = (tones: Tone[], times: number, gap: number): Tone[] =>
  Array.from({ length: times }, (_, i) => tones.map((t) => ({ ...t, delay: i * gap }))).flat();

/** Um toque inicia, dois encerram a atividade e três encerram o treino. */
export function tonesFor(kind: CueKind, style: SoundStyle): Tone[] {
  const { tones, gap } = STYLES[style];
  switch (kind) {
    case 'countdown':
      return [{ frequency: 990, gain: 0.6, length: 0.16, type: 'triangle' }];
    case 'warning':
      return repeat([{ frequency: 1760, gain: 0.3, length: 0.09, type: 'square' }], 3, 0.15);
    case 'start':
      return tones;
    case 'end':
      return repeat(tones, 2, gap);
    case 'finish':
      return repeat(tones, 3, gap);
  }
}

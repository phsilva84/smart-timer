import type { CueKind } from '../core/cues';
import type { SoundStyle } from '../core/settings';
import { tonesFor } from './sounds';

declare global {
  interface Navigator {
    /** Só no Safari: faz o som sair mesmo com o iPhone no silencioso. */
    audioSession?: { type: string };
  }
}

const UNLOCK_TIMEOUT_MS = 800;
const ATTACK = 0.004;
const SILENT = 0.0005;

/** Sons sintetizados no aparelho, agendados no relógio do áudio. */
export class AudioEngine {
  private context?: AudioContext;
  private output?: AudioNode;
  private readonly playing = new Set<OscillatorNode>();

  get ready(): boolean {
    return this.context?.state === 'running';
  }

  /** Precisa ser chamado a partir de um toque: os navegadores só liberam o som assim. */
  async unlock(): Promise<void> {
    const context = (this.context ??= this.create());
    if (context.state === 'running') return;
    await Promise.race([
      context.resume().catch(() => undefined),
      new Promise((resolve) => setTimeout(resolve, UNLOCK_TIMEOUT_MS)),
    ]);
  }

  play(kind: CueKind, style: SoundStyle, inMs = 0): void {
    const { context, output } = this;
    if (!context || !output || !this.ready) return;
    const base = context.currentTime + inMs / 1000;
    for (const tone of tonesFor(kind, style)) {
      const at = base + (tone.delay ?? 0);
      const end = at + tone.length;
      const oscillator = context.createOscillator();
      const envelope = context.createGain();
      oscillator.type = tone.type ?? 'sine';
      oscillator.frequency.value = tone.frequency;
      envelope.gain.setValueAtTime(0, at);
      envelope.gain.linearRampToValueAtTime(tone.gain, at + ATTACK);
      if (tone.sustain) envelope.gain.setValueAtTime(tone.gain, end - 0.05);
      envelope.gain.exponentialRampToValueAtTime(SILENT, end);
      oscillator.connect(envelope).connect(output);
      oscillator.start(at);
      oscillator.stop(end + 0.02);
      this.playing.add(oscillator);
      oscillator.onended = () => this.playing.delete(oscillator);
    }
  }

  /** Corta o que está tocando e o que já foi agendado. */
  silence(): void {
    for (const oscillator of this.playing) oscillator.stop();
    this.playing.clear();
  }

  private create(): AudioContext {
    if (navigator.audioSession) navigator.audioSession.type = 'playback';
    const context = new AudioContext();
    const compressor = context.createDynamicsCompressor();
    compressor.threshold.value = -14;
    compressor.ratio.value = 8;
    compressor.connect(context.destination);
    this.output = compressor;
    return context;
  }
}

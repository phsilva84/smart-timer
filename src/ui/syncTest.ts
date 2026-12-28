import type { AudioEngine } from '../audio/engine';
import { byId } from './dom';

const PERIOD_MS = 2000;
const FLASH_MS = 140;
const LOOKAHEAD_MS = 150;

/** Pisca uma luz junto com um bipe, para acertar o atraso do som na TV. */
export class SyncTest {
  private readonly lamp = byId('lamp');
  private readonly toggle = byId('sync');
  private interval = 0;
  private flashAt = 0;
  private beeped = false;

  constructor(
    private readonly audio: AudioEngine,
    private readonly delay: () => number,
  ) {
    this.toggle.onclick = () => (this.interval ? this.stop() : void this.start());
  }

  stop(): void {
    clearInterval(this.interval);
    this.interval = 0;
    this.lamp.classList.remove('on');
    this.toggle.textContent = 'Testar som e luz';
    this.audio.silence();
  }

  private async start(): Promise<void> {
    this.toggle.textContent = 'Parar teste';
    this.flashAt = performance.now() + PERIOD_MS;
    this.beeped = false;
    this.interval = window.setInterval(() => this.tick(), 16);
    await this.audio.unlock();
  }

  private tick(): void {
    const now = performance.now();
    const beepIn = this.flashAt - this.delay() - now;
    if (!this.beeped && beepIn < LOOKAHEAD_MS) {
      this.beeped = true;
      this.audio.play('countdown', 'beep', Math.max(0, beepIn));
    }
    this.lamp.classList.toggle('on', now >= this.flashAt && now < this.flashAt + FLASH_MS);
    // Espera também o bipe, que pode vir depois da luz.
    if (this.beeped && now > this.flashAt + PERIOD_MS / 4) {
      this.flashAt += PERIOD_MS;
      this.beeped = false;
    }
  }
}

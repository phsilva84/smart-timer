import type { AudioEngine } from '../audio/engine';
import { buildCues, CueQueue } from '../core/cues';
import { formatClock } from '../core/format';
import type { Settings } from '../core/settings';
import { WorkoutTimer } from '../core/timer';
import { buildSegments } from '../core/workout';
import type { ScreenWakeLock } from '../platform/wakeLock';
import { byId } from './dom';

const TICK_MS = 50;
/** Folga para o som sair na hora mesmo se uma atualização atrasar. */
const LOOKAHEAD_MS = 250;
const HIDE_CONTROLS_MS = 3000;

interface StageOptions {
  settings: Settings;
  audio: AudioEngine;
  wakeLock: ScreenWakeLock;
  onExit: () => void;
}

/** Tela do treino, a que aparece na TV. */
export class Stage {
  private readonly root = byId('stage');
  private readonly label = byId('label');
  private readonly position = byId('position');
  private readonly clock = byId('clock');
  private readonly next = byId('next');
  private readonly detail = byId('detail');
  private readonly bar = byId('bar');
  private readonly notice = byId('notice');
  private readonly controls = byId('controls');
  private readonly toggle = byId('toggle');
  private readonly exitButton = byId('exit');
  private readonly previousButton = byId('previous');
  private readonly skipButton = byId('skip');

  private timer?: WorkoutTimer;
  private cues = new CueQueue([]);
  private interval = 0;
  private hideTimeout = 0;
  private awake = true;

  constructor(private readonly options: StageOptions) {
    this.root.onclick = (event) => {
      if (!(event.target as Element).closest('button')) this.onBackgroundTap();
    };
    this.toggle.onclick = () => this.onToggle();
    this.skipButton.onclick = () => this.jump('next');
    this.previousButton.onclick = () => this.jump('previous');
    this.exitButton.onclick = () => this.exit();
    document.addEventListener('keydown', (event) => this.onKey(event));
    document.addEventListener('visibilitychange', () => {
      if (!document.hidden && this.state === 'running') void this.options.audio.unlock();
    });
  }

  async open(): Promise<void> {
    const { settings, audio } = this.options;
    const segments = buildSegments(settings[settings.mode]);
    this.timer = new WorkoutTimer(segments);
    this.cues = new CueQueue(buildCues(segments, settings.warning), settings.soundDelay);
    this.awake = true;
    this.root.hidden = false;
    this.draw();
    this.showControls();
    this.enterFullscreen();
    audio.silence();
    const opened = this.timer;
    await audio.unlock();
    // O som pode demorar a liberar; nesse meio tempo a pessoa pode ter saído.
    if (this.timer === opened) this.run();
  }

  private get state() {
    return this.timer?.snapshot(performance.now()).state;
  }

  private run(): void {
    const now = performance.now();
    this.timer?.start(now);
    this.cues.seek(this.timer?.elapsed(now) ?? 0);
    clearInterval(this.interval);
    this.interval = window.setInterval(() => this.tick(), TICK_MS);
    void this.options.wakeLock.acquire().then((awake) => {
      this.awake = awake;
    });
    this.tick();
    this.showControls();
  }

  private halt(): void {
    this.timer?.pause(performance.now());
    clearInterval(this.interval);
    this.options.audio.silence();
    this.options.wakeLock.release();
    this.draw();
    this.showControls();
  }

  private exit(): void {
    clearInterval(this.interval);
    clearTimeout(this.hideTimeout);
    this.timer = undefined;
    this.options.audio.silence();
    this.options.wakeLock.release();
    this.root.hidden = true;
    if (document.fullscreenElement) void document.exitFullscreen().catch(() => undefined);
    this.options.onExit();
  }

  private tick(): void {
    if (!this.timer) return;
    const { audio, settings, wakeLock } = this.options;
    const elapsed = this.timer.elapsed(performance.now());
    for (const cue of this.cues.take(elapsed, LOOKAHEAD_MS)) audio.play(cue.kind, settings.sound, cue.inMs);
    this.draw();
    if (this.state === 'finished') {
      clearInterval(this.interval);
      wakeLock.release();
      this.showControls();
    }
  }

  private draw(): void {
    if (!this.timer) return;
    const s = this.timer.snapshot(performance.now());
    const finished = s.state === 'finished';
    this.root.dataset.phase = finished ? 'finished' : s.phase;
    this.root.dataset.state = s.state;
    this.label.textContent = s.label;
    this.position.textContent = finished ? '' : `${s.current}/${s.total}`;
    this.detail.textContent = s.detail;
    this.next.textContent = s.next === 'Fim' ? 'Último' : s.next && `A seguir: ${s.next}`;
    const text = formatClock(s.clockMs);
    this.clock.textContent = text;
    this.clock.classList.toggle('wide', text.length > 4);
    this.bar.style.transform = `scaleX(${s.remaining})`;
    this.toggle.textContent = finished ? 'Repetir' : s.state === 'paused' ? 'Continuar' : 'Pausar';
    this.previousButton.hidden = this.skipButton.hidden = finished;
    this.exitButton.hidden = s.state === 'running' || s.state === 'idle';
    this.drawNotice(s.state === 'running');
  }

  private drawNotice(running: boolean): void {
    const text = !running ? ''
      : !this.options.audio.ready ? 'O som está parado. Toque na tela para ligar.'
      : !this.awake ? 'Este navegador não mantém a tela acesa. Desligue o bloqueio automático do celular.'
      : '';
    this.notice.textContent = text;
    // Sem som é grave e fica à vista; o outro aviso some com os botões.
    this.notice.hidden = !text || (this.options.audio.ready && this.controls.hidden);
  }

  private onToggle(): void {
    const state = this.state;
    if (state === 'running') this.halt();
    else if (state === 'finished') void this.open();
    else if (state === 'paused') void this.options.audio.unlock().then(() => this.state === 'paused' && this.run());
  }

  private jump(direction: 'next' | 'previous'): void {
    if (!this.timer || this.state === 'finished') return;
    const now = performance.now();
    this.timer[direction](now);
    this.options.audio.silence();
    this.cues.seek(this.timer.elapsed(now));
    if (this.state === 'paused') this.draw();
    else this.tick();
    this.showControls();
  }

  private onBackgroundTap(): void {
    void this.options.audio.unlock();
    if (this.controls.hidden || this.state !== 'running') this.showControls();
    else this.controls.hidden = true;
  }

  private onKey(event: KeyboardEvent): void {
    if (!this.timer) return;
    const actions: Record<string, () => void> = {
      ' ': () => this.onToggle(),
      ArrowRight: () => this.jump('next'),
      ArrowLeft: () => this.jump('previous'),
    };
    const action = actions[event.key];
    if (!action || event.repeat) return;
    event.preventDefault();
    action();
  }

  /** Com o treino rodando, os botões somem sozinhos para não poluir a TV. */
  private showControls(): void {
    this.controls.hidden = false;
    clearTimeout(this.hideTimeout);
    this.hideTimeout = window.setTimeout(() => {
      if (this.state === 'running') this.controls.hidden = true;
    }, HIDE_CONTROLS_MS);
  }

  private enterFullscreen(): void {
    // O iPhone não tem tela cheia para páginas; lá, basta seguir sem ela.
    if (document.fullscreenElement || !document.documentElement.requestFullscreen) return;
    document.documentElement.requestFullscreen({ navigationUI: 'hide' }).catch(() => undefined);
  }
}

import type { AudioEngine } from '../audio/engine';
import { formatSeconds } from '../core/format';
import {
  MAX_EXERCISES, MAX_NAME, NEW_EXERCISE, PRESETS, RANGES, SOUNDS, WARNINGS,
  type Mode, type Range, type Settings,
} from '../core/settings';
import { stepTime } from '../core/step';
import { buildSegments, durationMs, type Exercise, type WorkoutConfig } from '../core/workout';
import { button, byId, choice, el, stepper } from './dom';
import { SyncTest } from './syncTest';

const MODES: { value: Mode; name: string }[] = [
  { value: 'rounds', name: 'Rounds' },
  { value: 'circuit', name: 'Exercícios' },
];

interface SetupOptions {
  settings: Settings;
  audio: AudioEngine;
  onChange: () => void;
  onStart: () => void;
}

/** Tela de configuração do treino. */
export class Setup {
  private readonly root = byId('setup');
  private readonly sync: SyncTest;
  private readonly refreshers: (() => void)[] = [];

  constructor(private readonly options: SetupOptions) {
    const { settings, audio } = options;
    this.sync = new SyncTest(audio, () => settings.soundDelay);

    this.refreshers.push(
      choice(byId('mode'), MODES, (v) => settings.mode === v, (v) => {
        settings.mode = v;
        this.changed();
      }),
      choice(
        byId('presets'),
        PRESETS.map((p) => ({ value: p.config, name: p.name })),
        (config) => JSON.stringify(config) === JSON.stringify(settings.rounds),
        (config) => {
          Object.assign(settings.rounds, config);
          this.renderRounds();
          this.changed();
        },
      ),
      choice(byId('sound'), SOUNDS.map((s) => ({ value: s.id, name: s.name })), (v) => settings.sound === v, (v) => {
        settings.sound = v;
        this.changed();
        audio.silence();
        void audio.unlock().then(() => audio.play('start', v));
      }),
      choice(
        byId('warning'),
        WARNINGS.map((s) => ({ value: s, name: s ? `${s} s` : 'Sem aviso' })),
        (v) => settings.warning === v,
        (v) => {
          settings.warning = v;
          this.changed();
        },
      ),
    );

    byId('addExercise').onclick = () => {
      settings.circuit.exercises.push({ ...NEW_EXERCISE });
      this.renderExercises();
      this.changed();
      byId('exercises').querySelector<HTMLInputElement>('li:last-child input')?.focus();
    };
    byId('start').onclick = options.onStart;

    this.renderRounds();
    this.renderExercises();
    byId('circuitFields').replaceChildren(
      this.count('Voltas', settings.circuit, 'laps', RANGES.laps),
      this.time('Preparação', settings.circuit, 'prep', RANGES.prep),
    );
    byId('soundFields').replaceChildren(
      stepper({
        label: 'Antecipar som',
        get: () => settings.soundDelay,
        set: (d) => {
          const { min, max, step } = RANGES.soundDelay;
          settings.soundDelay = Math.min(max, Math.max(min, settings.soundDelay + d * step));
          this.changed();
        },
        format: (ms) => `${ms} ms`,
      }),
    );
    this.refresh();
  }

  show(): void {
    this.root.hidden = false;
  }

  hide(): void {
    this.sync.stop();
    this.root.hidden = true;
  }

  private get config(): WorkoutConfig {
    return this.options.settings[this.options.settings.mode];
  }

  private changed(): void {
    this.options.onChange();
    this.refresh();
  }

  private refresh(): void {
    const { mode } = this.options.settings;
    this.refreshers.forEach((refresh) => refresh());
    byId('roundsPanel').hidden = mode !== 'rounds';
    byId('circuitPanel').hidden = mode !== 'circuit';
    byId('total').textContent = formatSeconds(durationMs(buildSegments(this.config)) / 1000);
  }

  private renderRounds(): void {
    const { rounds } = this.options.settings;
    byId('roundsFields').replaceChildren(
      this.count('Rounds', rounds, 'rounds', RANGES.rounds),
      this.time('Atividade', rounds, 'work', RANGES.work),
      this.time('Descanso', rounds, 'rest', RANGES.rest),
      this.time('Preparação', rounds, 'prep', RANGES.prep),
    );
  }

  private renderExercises(): void {
    const { exercises } = this.options.settings.circuit;
    byId('exercises').replaceChildren(...exercises.map((exercise, i) => this.exerciseRow(exercise, i, exercises)));
    byId<HTMLButtonElement>('addExercise').disabled = exercises.length >= MAX_EXERCISES;
  }

  private exerciseRow(exercise: Exercise, i: number, list: Exercise[]): HTMLLIElement {
    const position = `exercício ${i + 1}`;
    const name = el('input', {
      type: 'text', value: exercise.name, maxLength: MAX_NAME, placeholder: `Exercício ${i + 1}`,
      autocomplete: 'off', enterKeyHint: 'done',
      oninput: () => {
        exercise.name = name.value;
        this.changed();
      },
    });
    name.setAttribute('aria-label', `Nome do ${position}`);

    const reorder = (edit: () => void) => () => {
      edit();
      this.renderExercises();
      this.changed();
    };
    const up = button('↑', reorder(() => list.splice(i - 1, 0, ...list.splice(i, 1))), `Subir ${position}`);
    const down = button('↓', reorder(() => list.splice(i + 1, 0, ...list.splice(i, 1))), `Descer ${position}`);
    const remove = button('✕', reorder(() => list.splice(i, 1)), `Remover ${position}`);
    up.disabled = i === 0;
    down.disabled = i === list.length - 1;
    remove.disabled = list.length === 1;

    return el(
      'li',
      {},
      el('div', { className: 'exerciseHead' }, name, up, down, remove),
      el(
        'div',
        { className: 'fields' },
        this.time('Atividade', exercise, 'work', RANGES.work, position),
        this.time('Descanso', exercise, 'rest', RANGES.rest, position),
        this.count('Séries', exercise, 'sets', RANGES.sets, position),
      ),
    );
  }

  private time<K extends string>(label: string, target: Record<K, number>, key: K, range: Range, context?: string) {
    return stepper({
      label, context,
      get: () => target[key],
      set: (d) => {
        target[key] = stepTime(target[key], d, range);
        this.changed();
      },
      format: formatSeconds,
    });
  }

  private count<K extends string>(label: string, target: Record<K, number>, key: K, range: Range, context?: string) {
    return stepper({
      label, context,
      get: () => target[key],
      set: (d) => {
        target[key] = Math.min(range.max, Math.max(range.min, target[key] + d * range.step));
        this.changed();
      },
    });
  }
}

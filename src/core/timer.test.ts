import { describe, expect, test } from 'vitest';
import { WorkoutTimer } from './timer';
import { buildSegments } from './workout';

const make = () =>
  new WorkoutTimer(buildSegments({ kind: 'rounds', prep: 5, rounds: 2, work: 60, rest: 20 }));

describe('WorkoutTimer', () => {
  test('parado, mostra o primeiro trecho inteiro', () => {
    const s = make().snapshot(999);
    expect([s.state, s.phase, s.clockMs]).toEqual(['idle', 'prep', 5000]);
  });

  test('segue o relógio, e não a quantidade de atualizações', () => {
    const t = make();
    t.start(1000);
    const s = t.snapshot(1000 + 30_000);
    expect([s.state, s.phase, s.clockMs]).toEqual(['running', 'work', 35_000]);
  });

  test('pausa congela o tempo e retomar continua de onde parou', () => {
    const t = make();
    t.start(0);
    t.pause(10_000);
    expect(t.snapshot(500_000).clockMs).toBe(55_000);
    expect(t.snapshot(500_000).state).toBe('paused');
    t.start(600_000);
    expect(t.snapshot(601_000).clockMs).toBe(54_000);
  });

  test('avançar vai ao começo do próximo trecho', () => {
    const t = make();
    t.start(0);
    t.next(10_000);
    const s = t.snapshot(10_000);
    expect([s.phase, s.clockMs]).toEqual(['rest', 20_000]);
  });

  test('avançar pausado continua pausado', () => {
    const t = make();
    t.start(0);
    t.pause(10_000);
    t.next(20_000);
    const s = t.snapshot(30_000);
    expect([s.state, s.phase, s.clockMs]).toEqual(['paused', 'rest', 20_000]);
  });

  test('avançar no último trecho encerra', () => {
    const t = make();
    t.start(0);
    t.next(0); t.next(0); t.next(0); t.next(0);
    expect(t.snapshot(0).state).toBe('finished');
  });

  test('voltar recomeça o trecho atual', () => {
    const t = make();
    t.start(0);
    t.previous(30_000);
    const s = t.snapshot(30_000);
    expect([s.phase, s.clockMs]).toEqual(['work', 60_000]);
  });

  test('voltar logo no começo do trecho vai ao anterior', () => {
    const t = make();
    t.start(0);
    t.previous(6000);
    expect(t.snapshot(6000).phase).toBe('prep');
  });

  test('termina sozinho no fim do tempo', () => {
    const t = make();
    t.start(0);
    const s = t.snapshot(145_000);
    expect([s.state, s.clockMs, s.next]).toEqual(['finished', 0, '']);
  });

  test('um treino de uma hora não acumula desvio', () => {
    const t = new WorkoutTimer(buildSegments({ kind: 'rounds', prep: 0, rounds: 60, work: 60, rest: 0 }));
    t.start(0);
    for (let now = 0; now < 3_599_000; now += 47) t.snapshot(now);
    const s = t.snapshot(3_599_000);
    expect([s.current, s.clockMs]).toEqual([60, 1000]);
  });
});

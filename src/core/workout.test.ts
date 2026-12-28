import { describe, expect, test } from 'vitest';
import { buildSegments, type CircuitConfig, type RoundsConfig } from './workout';

const rounds = (over: Partial<RoundsConfig> = {}): RoundsConfig => ({
  kind: 'rounds', prep: 10, rounds: 3, work: 180, rest: 60, ...over,
});
const circuit = (over: Partial<CircuitConfig> = {}): CircuitConfig => ({
  kind: 'circuit', prep: 5, laps: 1,
  exercises: [
    { name: 'Flexão', work: 30, rest: 15, sets: 2 },
    { name: 'Prancha', work: 40, rest: 20, sets: 1 },
  ],
  ...over,
});
const outline = (c: RoundsConfig | CircuitConfig) =>
  buildSegments(c).map((s) => [s.phase, s.label, (s.end - s.start) / 1000]);

describe('rounds', () => {
  test('alterna atividade e descanso, sem descanso depois do último round', () => {
    expect(outline(rounds())).toEqual([
      ['prep', 'Prepare', 10],
      ['work', 'Round', 180], ['rest', 'Descanso', 60],
      ['work', 'Round', 180], ['rest', 'Descanso', 60],
      ['work', 'Round', 180],
    ]);
  });

  test('os trechos são contíguos e começam em zero', () => {
    const segs = buildSegments(rounds());
    expect(segs[0]!.start).toBe(0);
    for (let i = 1; i < segs.length; i++) expect(segs[i]!.start).toBe(segs[i - 1]!.end);
    expect(segs.at(-1)!.end).toBe((10 + 3 * 180 + 2 * 60) * 1000);
  });

  test('tempo zero de preparação ou descanso não gera trecho', () => {
    expect(outline(rounds({ prep: 0, rest: 0, rounds: 2 }))).toEqual([
      ['work', 'Round', 180], ['work', 'Round', 180],
    ]);
  });

  test('o descanso mostra o round que vem a seguir', () => {
    const rest = buildSegments(rounds())[2]!;
    expect([rest.current, rest.total, rest.next]).toEqual([2, 3, 'Round 2']);
  });

  test('o último trecho anuncia o fim', () => {
    expect(buildSegments(rounds()).at(-1)!.next).toBe('Fim');
  });
});

describe('circuito', () => {
  test('repete as séries de cada exercício antes de passar ao próximo', () => {
    expect(outline(circuit())).toEqual([
      ['prep', 'Prepare', 5],
      ['work', 'Flexão', 30], ['rest', 'Descanso', 15],
      ['work', 'Flexão', 30], ['rest', 'Descanso', 15],
      ['work', 'Prancha', 40],
    ]);
  });

  test('as voltas repetem a lista e mantêm o descanso entre elas', () => {
    const segs = buildSegments(circuit({ laps: 2 }));
    expect(segs.filter((s) => s.phase === 'work').map((s) => s.label)).toEqual([
      'Flexão', 'Flexão', 'Prancha', 'Flexão', 'Flexão', 'Prancha',
    ]);
    expect(segs.filter((s) => s.phase === 'rest')).toHaveLength(5);
  });

  test('a preparação e o descanso mostram o próximo exercício', () => {
    const segs = buildSegments(circuit());
    expect(segs[0]!.next).toBe('Flexão');
    expect(segs[4]!.next).toBe('Prancha');
  });

  test('durante a atividade, o próximo é o próximo exercício, e não o descanso', () => {
    const segs = buildSegments(circuit());
    expect(segs[1]!.next).toBe('Flexão');
    expect(segs[3]!.next).toBe('Prancha');
  });

  test('exercício sem nome recebe um nome pela posição', () => {
    const c = circuit({ exercises: [{ name: '  ', work: 20, rest: 0, sets: 1 }] });
    expect(buildSegments(c)[1]!.label).toBe('Exercício 1');
  });

  test('sem exercícios não há treino', () => {
    expect(buildSegments(circuit({ exercises: [] }))).toEqual([]);
  });
});

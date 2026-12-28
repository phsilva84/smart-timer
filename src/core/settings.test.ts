import { expect, test } from 'vitest';
import { DEFAULTS, parseSettings, PRESETS } from './settings';

test('sem nada salvo, usa os valores padrão', () => {
  expect(parseSettings(null)).toEqual(DEFAULTS);
});

test('texto corrompido não quebra o app', () => {
  expect(parseSettings('{oops')).toEqual(DEFAULTS);
  expect(parseSettings('[]')).toEqual(DEFAULTS);
  expect(parseSettings('null')).toEqual(DEFAULTS);
});

test('o que foi salvo volta igual', () => {
  const s = structuredClone(DEFAULTS);
  s.mode = 'circuit';
  s.rounds.work = 45;
  s.circuit.exercises = [{ name: 'Mae geri', work: 25, rest: 5, sets: 4 }];
  s.sound = 'horn';
  s.soundDelay = 75;
  expect(parseSettings(JSON.stringify(s))).toEqual(s);
});

test('valor fora do limite ou de outro tipo volta ao padrão, sem perder o resto', () => {
  const s = parseSettings(JSON.stringify({ rounds: { rounds: 9999, work: '30', rest: 25 }, sound: 'x', soundDelay: 1e9 }));
  expect(s.rounds).toEqual({ ...DEFAULTS.rounds, rest: 25 });
  expect([s.sound, s.soundDelay]).toEqual([DEFAULTS.sound, DEFAULTS.soundDelay]);
});

test('lista de exercícios vazia ou inválida volta ao padrão', () => {
  expect(parseSettings('{"circuit":{"exercises":[]}}').circuit).toEqual(DEFAULTS.circuit);
  expect(parseSettings('{"circuit":{"exercises":[3,null]}}').circuit).toEqual(DEFAULTS.circuit);
});

test('todo protocolo pronto respeita os limites dos campos', () => {
  for (const p of PRESETS) expect(parseSettings(JSON.stringify({ rounds: p.config })).rounds).toEqual(p.config);
});

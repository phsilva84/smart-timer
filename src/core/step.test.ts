import { expect, test } from 'vitest';
import { stepTime } from './step';

const range = { min: 5, max: 3600, step: 5 };

test('o passo cresce com o tempo, para chegar rápido a rounds longos', () => {
  expect([stepTime(30, 1, range), stepTime(60, 1, range), stepTime(300, 1, range)]).toEqual([35, 75, 360]);
});

test('diminuir desfaz o aumento', () => {
  for (const v of [30, 55, 60, 285, 300, 600]) expect(stepTime(stepTime(v, 1, range), -1, range)).toBe(v);
});

test('não passa dos limites', () => {
  expect([stepTime(5, -1, range), stepTime(3600, 1, range)]).toEqual([5, 3600]);
});

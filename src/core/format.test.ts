import { expect, test } from 'vitest';
import { formatClock, formatSeconds } from './format';

test('formata segundos como minutos e segundos', () => {
  expect([0, 9, 65, 600].map(formatSeconds)).toEqual(['0:00', '0:09', '1:05', '10:00']);
});

test('o relógio arredonda para cima e só mostra zero no fim', () => {
  expect([60_000, 59_999, 59_000, 1, 0].map(formatClock)).toEqual(['1:00', '1:00', '0:59', '0:01', '0:00']);
});

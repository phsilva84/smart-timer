import type { Range } from './settings';

const stepAt = (seconds: number): number => (seconds < 60 ? 5 : seconds < 300 ? 15 : 60);

/** Soma ou subtrai tempo com passo maior em durações maiores. */
export function stepTime(seconds: number, direction: 1 | -1, { min, max }: Range): number {
  const step = stepAt(direction > 0 ? seconds : seconds - 1);
  return Math.min(max, Math.max(min, seconds + direction * step));
}

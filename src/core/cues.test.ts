import { describe, expect, test } from 'vitest';
import { buildCues, CueQueue } from './cues';
import { buildSegments } from './workout';

const cues = (over: object, warning = 10) =>
  buildCues(buildSegments({ kind: 'rounds', prep: 5, rounds: 2, work: 60, rest: 20, ...over }), warning)
    .map((c) => `${c.at / 1000} ${c.kind}`);

describe('buildCues', () => {
  test('conta 3-2-1 antes de cada mudança e marca início, aviso, fim e encerramento', () => {
    expect(cues({})).toEqual([
      '2 countdown', '3 countdown', '4 countdown', '5 start',
      '55 warning', '62 countdown', '63 countdown', '64 countdown', '65 end',
      '82 countdown', '83 countdown', '84 countdown', '85 start',
      '135 warning', '142 countdown', '143 countdown', '144 countdown', '145 finish',
    ]);
  });

  test('sem preparação, o início toca no instante zero', () => {
    expect(cues({ prep: 0 })[0]).toBe('0 start');
  });

  test('sem descanso, a virada de um round para outro toca o início', () => {
    expect(cues({ rest: 0 })).toContain('65 start');
  });

  test('o aviso final pode ser desligado', () => {
    expect(cues({}, 0).filter((c) => c.includes('warning'))).toEqual([]);
  });

  test('o aviso final não toca quando a atividade não é mais longa que ele', () => {
    expect(cues({ work: 10 }).filter((c) => c.includes('warning'))).toEqual([]);
  });

  test('trecho curto não toca bipes antes de começar', () => {
    expect(cues({ prep: 2, rounds: 1 }).slice(0, 2)).toEqual(['1 countdown', '2 start']);
  });
});

describe('CueQueue', () => {
  const list = [
    { at: 1000, kind: 'countdown' as const },
    { at: 2000, kind: 'start' as const },
    { at: 9000, kind: 'end' as const },
  ];

  test('entrega cada som uma única vez, com o tempo que falta', () => {
    const q = new CueQueue(list);
    expect(q.take(800, 250)).toEqual([{ kind: 'countdown', inMs: 200 }]);
    expect(q.take(850, 250)).toEqual([]);
  });

  test('antecipa o som pelo atraso configurado', () => {
    const q = new CueQueue(list, 300);
    expect(q.take(600, 250)).toEqual([{ kind: 'countdown', inMs: 100 }]);
  });

  test('descarta som muito atrasado em vez de tocar fora de hora', () => {
    const q = new CueQueue(list);
    expect(q.take(8900, 250)).toEqual([{ kind: 'end', inMs: 100 }]);
  });

  test('depois de reposicionar, toca de novo o que ainda não passou', () => {
    const q = new CueQueue(list);
    q.take(1900, 250);
    q.seek(1950);
    expect(q.take(1950, 250)).toEqual([{ kind: 'start', inMs: 50 }]);
  });

  test('ao pular para o começo de um trecho, o som desse instante toca mesmo com atraso configurado', () => {
    const q = new CueQueue(list, 300);
    q.seek(2000);
    expect(q.take(2000, 250)).toEqual([{ kind: 'start', inMs: 0 }]);
  });
});

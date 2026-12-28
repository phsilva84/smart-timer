import { expect, test, type Page } from '@playwright/test';

/** Registra a frequência de cada som agendado, para conferir os avisos sem ouvir. */
async function recordSounds(page: Page) {
  await page.addInitScript(() => {
    const log: number[] = [];
    (window as unknown as { sounds: number[] }).sounds = log;
    const start = OscillatorNode.prototype.start;
    OscillatorNode.prototype.start = function (when) {
      log.push(Math.round(this.frequency.value));
      return start.call(this, when);
    };
  });
}
const sounds = (page: Page) => page.evaluate(() => (window as unknown as { sounds: number[] }).sounds);
const count = (list: number[], frequency: number) => list.filter((f) => f === frequency).length;

test.beforeEach(async ({ page }) => {
  await recordSounds(page);
  await page.clock.install();
  await page.goto('/');
});

/** Começa com o relógio parado, para o teste controlar cada segundo. */
async function start(page: Page) {
  await page.clock.pauseAt(Date.now() + 3_600_000);
  await page.getByRole('button', { name: 'Iniciar treino' }).click();
  await expect(page.locator('#stage')).toHaveAttribute('data-state', 'running');
}

test('um treino de rounds vai da preparação ao fim com todos os sons', async ({ page }) => {
  await page.getByRole('button', { name: 'Tabata' }).click();
  await expect(page.locator('#total')).toHaveText('4:00');
  await start(page);
  const stage = page.locator('#stage');
  await expect(stage).toHaveAttribute('data-phase', 'prep');
  await expect(page.locator('#next')).toHaveText('A seguir: Round 1');

  await page.clock.runFor(10_500);
  await expect(stage).toHaveAttribute('data-phase', 'work');
  await expect(page.locator('#clock')).toHaveText('0:20');
  await expect(page.locator('#controls')).toBeHidden();

  await page.clock.runFor(20_000);
  await expect(stage).toHaveAttribute('data-phase', 'rest');
  await expect(page.locator('#next')).toHaveText('A seguir: Round 2');

  await page.clock.runFor(4 * 60_000);
  await expect(stage).toHaveAttribute('data-state', 'finished');
  const played = await sounds(page);
  expect(count(played, 990), '3-2-1 antes de cada uma das 16 mudanças').toBe(16 * 3);
  expect(count(played, 392), '8 inícios, 7 fins em dobro e o final triplo').toBe(8 + 7 * 2 + 3);
  expect(count(played, 1760), 'aviso triplo em cada um dos 8 rounds').toBe(8 * 3);
});

test('o circuito mostra o exercício atual, a série e o próximo', async ({ page }) => {
  await page.getByRole('button', { name: 'Exercícios' }).click();
  await page.getByLabel('Nome do exercício 1').fill('Gyaku <b>zuki</b>');
  await start(page);
  await page.clock.runFor(11_000);
  await expect(page.locator('#label')).toHaveText('Gyaku <b>zuki</b>');
  await expect(page.locator('#next')).toHaveText('A seguir: Flexão');
  await page.locator('#stage').click({ position: { x: 100, y: 100 } });
  await page.getByRole('button', { name: 'Pular' }).click();
  await page.getByRole('button', { name: 'Pular' }).click();
  await expect(page.locator('#label')).toHaveText('Flexão');
  await expect(page.locator('#detail')).toHaveText('Série 1/2');
});

test('pausar congela o tempo e só então mostra Sair', async ({ page }) => {
  await start(page);
  await expect(page.getByRole('button', { name: 'Sair' })).toBeHidden();
  await page.clock.runFor(2000);
  await page.getByRole('button', { name: 'Pausar' }).click();
  const frozen = await page.locator('#clock').textContent();
  await page.clock.runFor(60_000);
  await expect(page.locator('#clock')).toHaveText(frozen!);
  await page.getByRole('button', { name: 'Sair' }).click();
  await expect(page.getByRole('button', { name: 'Iniciar treino' })).toBeVisible();
});

test('os ajustes e os exercícios continuam salvos depois de reabrir', async ({ page }) => {
  await page.getByRole('button', { name: 'Exercícios' }).click();
  await page.getByRole('button', { name: 'Remover exercício 4' }).click();
  await page.getByRole('button', { name: 'Adicionar exercício' }).click();
  await page.keyboard.type('Mawashi geri');
  await page.getByRole('button', { name: 'Subir exercício 4' }).click();
  await page.reload();
  await expect(page.getByLabel('Nome do exercício 3')).toHaveValue('Mawashi geri');
  await expect(page.getByLabel('Nome do exercício 4')).toHaveValue('Agachamento');
});

for (const viewport of [{ width: 375, height: 514 }, { width: 667, height: 320 }, { width: 1280, height: 720 }]) {
  test(`cabe na tela de ${viewport.width}×${viewport.height}`, async ({ page }) => {
    await page.setViewportSize(viewport);
    const overflow = () => page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
    expect(await overflow()).toBeLessThanOrEqual(0);
    await page.getByRole('button', { name: 'Exercícios' }).click();
    expect(await overflow()).toBeLessThanOrEqual(0);
    await page.getByRole('button', { name: 'Rounds', exact: true }).click();
    await page.getByRole('button', { name: 'AMRAP 12 min' }).click();
    await start(page);
    await page.getByRole('button', { name: 'Pausar' }).click();
    const face = (await page.locator('#clock').boundingBox())!;
    const controls = (await page.locator('#controls').boundingBox())!;
    expect(face.y + face.height, 'os botões não cobrem o relógio').toBeLessThanOrEqual(controls.y);
    for (const b of await page.locator('#controls button').all()) {
      expect(await b.evaluate((e) => e.scrollWidth - e.clientWidth)).toBeLessThanOrEqual(0);
      const box = (await b.boundingBox())!;
      expect(box.x + box.width).toBeLessThanOrEqual(viewport.width);
    }
    await page.getByRole('button', { name: 'Continuar' }).click();
    await page.clock.runFor(14_000);
    const clock = (await page.locator('#clock').boundingBox())!;
    expect(clock.x).toBeGreaterThanOrEqual(0);
    expect(clock.x + clock.width).toBeLessThanOrEqual(viewport.width);
  });
}

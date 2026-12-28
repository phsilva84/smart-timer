export function byId<T extends HTMLElement = HTMLElement>(id: string): T {
  const element = document.getElementById(id);
  if (!element) throw new Error(`Elemento #${id} não encontrado`);
  return element as T;
}

type Child = Node | string;

/** Cria elementos sempre com texto puro: nomes digitados nunca viram HTML. */
export function el<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  props: Partial<HTMLElementTagNameMap[K]> = {},
  ...children: Child[]
): HTMLElementTagNameMap[K] {
  const element = Object.assign(document.createElement(tag), props);
  element.append(...children);
  return element;
}

export function button(text: string, onClick: () => void, label = text): HTMLButtonElement {
  const element = el('button', { type: 'button', onclick: onClick }, text);
  if (label !== text) element.setAttribute('aria-label', label);
  return element;
}

export interface StepperOptions {
  label: string;
  /** Diferencia campos repetidos para leitores de tela, como "Flexão". */
  context?: string;
  get: () => number;
  set: (direction: 1 | -1) => void;
  format?: (value: number) => string;
}

export function stepper({ label, context, get, set, format = String }: StepperOptions): HTMLElement {
  const output = el('output');
  const render = () => {
    output.textContent = format(get());
  };
  const change = (direction: 1 | -1) => () => {
    set(direction);
    render();
  };
  const name = context ? `${label}, ${context}` : label;
  render();
  return el(
    'div',
    { className: 'stepper' },
    el('span', {}, label),
    button('−', change(-1), `Diminuir ${name}`),
    output,
    button('+', change(1), `Aumentar ${name}`),
  );
}

/** Grupo de opções em que só uma vale por vez. */
export function choice<T>(
  container: HTMLElement,
  options: readonly { value: T; name: string }[],
  isActive: (value: T) => boolean,
  onPick: (value: T) => void,
): () => void {
  const buttons = options.map(({ value, name }) => button(name, () => onPick(value)));
  container.replaceChildren(...buttons);
  return () => buttons.forEach((b, i) => b.setAttribute('aria-pressed', String(isActive(options[i]!.value))));
}

/**
 * Small helpers for building screens from the DOM itself: no markup is parsed from text, so nothing a
 * person wrote can become markup.
 */

export type Attributes = Readonly<Record<string, string | number | boolean | null | undefined>>;
export type Child = Node | string;

/** An element with attributes (`true` sets an empty one; `false`, `null` and `undefined` leave it out) and children. */
export function el<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  attributes: Attributes = {},
  children: readonly Child[] = [],
): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag);
  for (const [name, value] of Object.entries(attributes)) {
    if (value === undefined || value === null || value === false) continue;
    node.setAttribute(name, value === true ? '' : String(value));
  }
  node.append(...children);
  return node;
}

/** A button that runs `action` when pressed, by touch, mouse or keyboard. */
export function button(attributes: Attributes, children: readonly Child[], action: () => void): HTMLButtonElement {
  const node = el('button', { type: 'button', ...attributes }, children);
  node.addEventListener('click', action);
  return node;
}

/** A screen's heading, which takes focus when the screen opens, so keyboard and screen-reader users start there. */
export function heading(text: string, id?: string): HTMLHeadingElement {
  return el('h1', { tabindex: -1, id }, [text]);
}

/** Moves focus to the first heading inside `root`, without scrolling past it. */
export function focusHeading(root: ParentNode): void {
  const found = root.querySelector('h1');
  if (found instanceof HTMLElement) found.focus({ preventScroll: true });
}

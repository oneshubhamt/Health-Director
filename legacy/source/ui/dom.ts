export function qs<T extends Element = HTMLElement>(
  selector: string,
  root: ParentNode = document,
): T | null {
  return root.querySelector<T>(selector);
}

export function qsa<T extends Element = HTMLElement>(
  selector: string,
  root: ParentNode = document,
): T[] {
  return [...root.querySelectorAll<T>(selector)];
}

export function byId<T extends HTMLElement = HTMLElement>(id: string): T | null {
  const el = document.getElementById(id);
  return el as T | null;
}

export function getData(el: Element | null | undefined, key: string): string | undefined {
  if (!el) return undefined;
  if (el instanceof HTMLElement || el instanceof SVGElement) {
    return el.dataset[key];
  }
  return el.getAttribute(`data-${key}`) ?? undefined;
}

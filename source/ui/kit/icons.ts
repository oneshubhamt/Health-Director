/**
 * The few icons the shell needs until the design kit (package 1.4): line drawings on a 24-unit grid,
 * in the text's own colour, hidden from screen readers (the label beside each says what it is). The
 * tab icons follow today's app.
 */

const DRAWINGS = {
  /** Today: a bolt, as in today's app. */
  today: ['M13 2 4 14h7l-1 8 9-12h-7z'],
  /** Food: a bowl with steam. */
  food: ['M3 12h18a9 8 0 0 1-18 0z', 'M9 8c0-1.5 1.5-1.5 1.5-3S9 3.5 9 2', 'M14 8c0-1.5 1.5-1.5 1.5-3S14 3.5 14 2'],
  /** Training: a barbell, as today's Lifts. */
  training: ['M6.5 7v10M17.5 7v10M3.5 9.5v5M20.5 9.5v5M6.5 12h11'],
  /** Body: a figure, as today's. */
  body: ['M12 2.5a2.5 2.5 0 1 1 0 5 2.5 2.5 0 1 1 0-5z', 'M12 8v7M7 11l5-3 5 3M9 21l3-6 3 6'],
  /** More: three dots. */
  more: [
    'M5 10.5a1.5 1.5 0 1 1 0 3 1.5 1.5 0 1 1 0-3z',
    'M12 10.5a1.5 1.5 0 1 1 0 3 1.5 1.5 0 1 1 0-3z',
    'M19 10.5a1.5 1.5 0 1 1 0 3 1.5 1.5 0 1 1 0-3z',
  ],
  /** Settings: three sliders. */
  settings: ['M4 6h10M18 6h2M4 12h4M12 12h8M4 18h12', 'M16 4v4M10 10v4M18 16v4'],
  /** Everything: four tiles. */
  everything: ['M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z'],
  /** Simple: the sun over a day. */
  simple: [
    'M12 8a4 4 0 1 1 0 8 4 4 0 1 1 0-8z',
    'M12 2v2M12 20v2M2 12h2M20 12h2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4',
  ],
} as const satisfies Readonly<Record<string, readonly string[]>>;

export type IconName = keyof typeof DRAWINGS;

const SVG = 'http://www.w3.org/2000/svg';

export function icon(name: IconName): SVGSVGElement {
  const svg = document.createElementNS(SVG, 'svg');
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('aria-hidden', 'true');
  svg.setAttribute('focusable', 'false');
  svg.setAttribute('class', 'icon');
  for (const d of DRAWINGS[name]) {
    const path = document.createElementNS(SVG, 'path');
    path.setAttribute('d', d);
    svg.append(path);
  }
  return svg;
}

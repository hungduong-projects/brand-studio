"use client";

import { useEffect, useId, useRef } from 'react';
import type { ElementType, HTMLAttributes } from 'react';

const svg = 'http://www.w3.org/2000/svg';
const maps = new Map<string, string>();

/** Only Chromium draws an SVG filter inside backdrop-filter; the others would show nothing behind the glass. */
const canRefract = () => typeof navigator !== 'undefined' && 'userAgentData' in navigator
  && !window.matchMedia('(prefers-reduced-transparency: reduce)').matches;

/** A displacement map for a rounded rectangle: neutral grey inside, bending inward over the bezel at the edge. */
function displacementMap(width: number, height: number, radius: number, bezel: number) {
  const key = `${width}x${height}r${radius}b${bezel}`;
  const cached = maps.get(key);
  if (cached) return cached;
  const canvas = document.createElement('canvas');
  canvas.width = width; canvas.height = height;
  const context = canvas.getContext('2d');
  if (!context) return '';
  const image = context.createImageData(width, height);
  const halfW = width / 2, halfH = height / 2;
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const px = x + .5 - halfW, py = y + .5 - halfH;
      const qx = Math.abs(px) - (halfW - radius), qy = Math.abs(py) - (halfH - radius);
      let inside: number, nx = 0, ny = 0;
      if (qx > 0 && qy > 0) { const length = Math.hypot(qx, qy); inside = radius - length; nx = qx / length; ny = qy / length; }
      else if (qx > qy) { inside = halfW - Math.abs(px); nx = 1; }
      else { inside = halfH - Math.abs(py); ny = 1; }
      const t = inside < 0 ? 0 : Math.max(0, 1 - inside / bezel);
      const pull = t * t;
      const i = (y * width + x) * 4;
      image.data[i] = 128 - Math.sign(px) * nx * pull * 127;
      image.data[i + 1] = 128 - Math.sign(py) * ny * pull * 127;
      image.data[i + 2] = 128;
      image.data[i + 3] = 255;
    }
  }
  context.putImageData(image, 0, 0);
  const url = canvas.toDataURL();
  if (maps.size > 64) maps.delete(maps.keys().next().value!);
  maps.set(key, url);
  return url;
}

function node<K extends keyof SVGElementTagNameMap>(name: K, attributes: Record<string, string | number>) {
  const element = document.createElementNS(svg, name);
  for (const [key, value] of Object.entries(attributes)) element.setAttribute(key, String(value));
  return element;
}

function defs() {
  let host = document.getElementById('bs-glass-defs');
  if (!host) {
    host = node('svg', { id: 'bs-glass-defs', width: 0, height: 0, 'aria-hidden': 'true', style: 'position:absolute;pointer-events:none' }) as unknown as HTMLElement;
    document.body.append(host);
  }
  return host;
}

/** Bends the backdrop by the map, splitting red, green and blue slightly so the rim fringes like real glass. */
function refraction(id: string, width: number, height: number, href: string, scale: number) {
  const box = { x: 0, y: 0, width, height };
  const filter = node('filter', { id, ...box, filterUnits: 'userSpaceOnUse', primitiveUnits: 'userSpaceOnUse', 'color-interpolation-filters': 'sRGB' });
  filter.append(node('feImage', { href, ...box, preserveAspectRatio: 'none', result: 'map' }));
  const channels: [string, number, string][] = [
    ['r', 1.04, '1 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 1 0'],
    ['g', 1, '0 0 0 0 0  0 1 0 0 0  0 0 0 0 0  0 0 0 1 0'],
    ['b', .96, '0 0 0 0 0  0 0 0 0 0  0 0 1 0 0  0 0 0 1 0'],
  ];
  for (const [channel, spread, values] of channels) {
    filter.append(
      node('feDisplacementMap', { in: 'SourceGraphic', in2: 'map', scale: scale * spread, xChannelSelector: 'R', yChannelSelector: 'G', result: `${channel}-bent` }),
      node('feColorMatrix', { in: `${channel}-bent`, type: 'matrix', values, result: channel }),
    );
  }
  filter.append(
    node('feComposite', { in: 'r', in2: 'g', operator: 'arithmetic', k2: 1, k3: 1, result: 'rg' }),
    node('feComposite', { in: 'rg', in2: 'b', operator: 'arithmetic', k2: 1, k3: 1 }),
  );
  return filter;
}

export interface GlassProps extends HTMLAttributes<HTMLElement> {
  /** The element to render. */
  as?: ElementType;
  /** How strongly the edge bends what is behind it, in pixels. 0 turns refraction off. Chromium only; other browsers show the blurred glass. */
  refract?: number;
  /** Blur depth: `control` for buttons and bars, `panel` for cards and sidebars, `sheet` for dialogs over busy content. */
  depth?: 'control' | 'panel' | 'sheet';
  /** `pill` rounds the ends fully. */
  shape?: 'rounded' | 'pill';
}

/** A clear glass surface: light blur, a hairline edge, a lit rim, and in Chromium an edge that bends what is behind it. */
export function Glass({ as: Tag = 'div', refract = 10, depth = 'control', shape = 'rounded', className = '', children, ...props }: GlassProps) {
  const ref = useRef<HTMLElement>(null);
  const id = `bs-glass-${useId().replace(/[^\w-]/g, '')}`;
  useEffect(() => {
    const element = ref.current;
    if (!element || refract <= 0 || !canRefract()) return;
    let filter: SVGFilterElement | null = null;
    const draw = () => {
      const width = Math.round(element.offsetWidth), height = Math.round(element.offsetHeight);
      if (!width || !height) return;
      const radius = Math.min(parseFloat(getComputedStyle(element).borderTopLeftRadius) || 0, width / 2, height / 2);
      const href = displacementMap(width, height, radius, Math.min(Math.max(radius, 16), width / 2, height / 2));
      if (!href) return;
      filter?.remove();
      filter = refraction(id, width, height, href, refract * 2);
      defs().append(filter);
      element.style.setProperty('--bs-glass-filter', `url("#${id}") var(--bs-glass-finish)`);
    };
    const observer = new ResizeObserver(draw);
    observer.observe(element);
    return () => { observer.disconnect(); filter?.remove(); element.style.removeProperty('--bs-glass-filter'); };
  }, [id, refract]);
  return <Tag {...props} ref={ref} className={`bs-glass ${className}`} data-depth={depth === 'control' ? undefined : depth} data-shape={shape === 'pill' ? 'pill' : undefined}>{children}</Tag>;
}

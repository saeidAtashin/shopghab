import type { MmCircle, MmRect, PhoneBackGeometry } from "./types";

/** Extra millimetres around every camera circle so the case lip clears the bump. */
export const CASE_CLEARANCE_MM = 1.2;

const PRINT_SAFE = { top: 0.05, right: 0.04, bottom: 0.06, left: 0.04 } as const;

type Box = { x: number; y: number; width: number; height: number };

export type ApproxBackInput = {
  slug: string;
  widthMm: number;
  heightMm: number;
  cornerRadiusMm: number;
  lenses: MmCircle[];
  flash?: MmRect;
  lidar?: MmCircle;
  island?: MmRect;
  logo?: MmCircle;
};

function round2(value: number): number {
  return Math.round(value * 100) / 100;
}

function circleBox(circle: MmCircle, pad: number): Box {
  return {
    x: circle.cx - circle.r - pad,
    y: circle.cy - circle.r - pad,
    width: (circle.r + pad) * 2,
    height: (circle.r + pad) * 2,
  };
}

function rectBox(rect: MmRect, pad: number): Box {
  return {
    x: rect.x - pad,
    y: rect.y - pad,
    width: rect.width + pad * 2,
    height: rect.height + pad * 2,
  };
}

function unionBox(a: Box, b: Box): Box {
  const x = Math.min(a.x, b.x);
  const y = Math.min(a.y, b.y);
  const right = Math.max(a.x + a.width, b.x + b.width);
  const bottom = Math.max(a.y + a.height, b.y + b.height);
  return { x, y, width: right - x, height: bottom - y };
}

function fitBoxInBody(box: Box, widthMm: number, heightMm: number): Box {
  let { x, y, width, height } = box;
  if (x < 0) x = 0;
  if (y < 0) y = 0;
  if (x + width > widthMm) x = Math.max(0, widthMm - width);
  if (y + height > heightMm) y = Math.max(0, heightMm - height);
  return { x, y, width, height };
}

function flashCircle(flash: MmRect): MmCircle {
  return {
    cx: flash.x + flash.width / 2,
    cy: flash.y + flash.height / 2,
    r: Math.max(flash.width, flash.height) / 2,
  };
}

function circleOverlapsRect(circle: MmCircle, rect: Box): boolean {
  const nearestX = Math.min(Math.max(circle.cx, rect.x), rect.x + rect.width);
  const nearestY = Math.min(Math.max(circle.cy, rect.y), rect.y + rect.height);
  const dx = circle.cx - nearestX;
  const dy = circle.cy - nearestY;
  return dx * dx + dy * dy < circle.r * circle.r;
}

/**
 * Approximate millimetre backs for phones that have no GlassBack measurement.
 * One rounded rectangle holds every lens, flash, and sensor.
 */
export function buildApproxBack(input: ApproxBackInput): PhoneBackGeometry {
  const pads: Box[] = input.lenses.map((lens) => circleBox(lens, CASE_CLEARANCE_MM));
  if (input.flash) pads.push(circleBox(flashCircle(input.flash), CASE_CLEARANCE_MM));
  if (input.lidar) pads.push(circleBox(input.lidar, CASE_CLEARANCE_MM));
  if (input.island) pads.push(rectBox(input.island, 0.4));

  let module = pads[0]!;
  for (const pad of pads.slice(1)) module = unionBox(module, pad);
  module = fitBoxInBody(module, input.widthMm, input.heightMm);

  const islandRadius = input.island?.cornerRadius ?? 3;
  const cornerRadius = Math.min(islandRadius, module.width / 2, module.height / 2);

  const inset = PRINT_SAFE;
  const logo =
    input.logo && !circleOverlapsRect(input.logo, module)
      ? {
          cx: round2(input.logo.cx),
          cy: round2(input.logo.cy),
          r: round2(input.logo.r),
        }
      : undefined;

  return {
    chassisTemplate: `approx:${input.slug}`,
    cornerRadiusMm: input.cornerRadiusMm,
    camera: {
      module: {
        x: round2(module.x),
        y: round2(module.y),
        width: round2(module.width),
        height: round2(module.height),
        cornerRadius: round2(cornerRadius),
      },
      lenses: input.lenses.map((lens) => ({
        cx: round2(lens.cx),
        cy: round2(lens.cy),
        r: round2(lens.r),
      })),
      flash: input.flash
        ? {
            x: round2(input.flash.x),
            y: round2(input.flash.y),
            width: round2(input.flash.width),
            height: round2(input.flash.height),
          }
        : undefined,
      lidar: input.lidar
        ? {
            cx: round2(input.lidar.cx),
            cy: round2(input.lidar.cy),
            r: round2(input.lidar.r),
          }
        : undefined,
    },
    logo,
    printSafeInsetMm: {
      top: round2(inset.top * input.heightMm),
      right: round2(inset.right * input.widthMm),
      bottom: round2(inset.bottom * input.heightMm),
      left: round2(inset.left * input.widthMm),
    },
  };
}

export function appleLogo(widthMm: number, heightMm: number): MmCircle {
  return {
    cx: widthMm / 2,
    cy: heightMm * 0.52,
    r: Math.min(widthMm, heightMm) * 0.038,
  };
}

export function isolatedTriple(options: {
  slug: string;
  widthMm: number;
  heightMm: number;
  lensR: number;
  spacing: number;
  flashSize: number;
  cornerRadiusMm?: number;
  logo?: MmCircle;
}): PhoneBackGeometry {
  const cx = 5.2 + options.lensR + CASE_CLEARANCE_MM;
  const top = 5.2 + options.lensR + CASE_CLEARANCE_MM;
  const lenses: MmCircle[] = [0, 1, 2].map((index) => ({
    cx,
    cy: top + index * options.spacing,
    r: options.lensR,
  }));
  return buildApproxBack({
    slug: options.slug,
    widthMm: options.widthMm,
    heightMm: options.heightMm,
    cornerRadiusMm: options.cornerRadiusMm ?? 10,
    lenses,
    flash: {
      x: cx + options.lensR + 2.4,
      y: top + options.spacing * 0.45,
      width: options.flashSize,
      height: options.flashSize,
    },
    logo: options.logo,
  });
}

export function isolatedDual(options: {
  slug: string;
  widthMm: number;
  heightMm: number;
  lensR: number;
  spacing: number;
  flashSize: number;
  cornerRadiusMm?: number;
  logo?: MmCircle;
}): PhoneBackGeometry {
  const cx = 5.2 + options.lensR + CASE_CLEARANCE_MM;
  const top = 5.2 + options.lensR + CASE_CLEARANCE_MM;
  return buildApproxBack({
    slug: options.slug,
    widthMm: options.widthMm,
    heightMm: options.heightMm,
    cornerRadiusMm: options.cornerRadiusMm ?? 10,
    lenses: [
      { cx, cy: top, r: options.lensR },
      { cx, cy: top + options.spacing, r: options.lensR * 0.72 },
    ],
    flash: {
      x: cx + options.lensR + 2.2,
      y: top + options.spacing * 0.35,
      width: options.flashSize,
      height: options.flashSize,
    },
    logo: options.logo,
  });
}

export function pillIsland(options: {
  slug: string;
  widthMm: number;
  heightMm: number;
  islandW: number;
  islandH: number;
  lensR: number;
  lensCount?: 2 | 3;
  cornerRadiusMm?: number;
}): PhoneBackGeometry {
  const island: MmRect = {
    x: 5.1,
    y: 5.0,
    width: options.islandW,
    height: options.islandH,
    cornerRadius: options.islandW / 2,
  };
  const cx = island.x + island.width / 2;
  const inset = options.lensR + 1.6;
  const span = island.height - inset * 2;
  const count = options.lensCount ?? 3;
  const lenses: MmCircle[] = Array.from({ length: count }, (_, index) => ({
    cx,
    cy: island.y + inset + (count === 1 ? 0 : (span * index) / (count - 1)),
    r: options.lensR,
  }));
  return buildApproxBack({
    slug: options.slug,
    widthMm: options.widthMm,
    heightMm: options.heightMm,
    cornerRadiusMm: options.cornerRadiusMm ?? 10,
    island,
    lenses,
    flash: {
      x: island.x + island.width + 2.2,
      y: island.y + 4.2,
      width: 3.6,
      height: 3.6,
    },
  });
}

export function quadIsland(options: {
  slug: string;
  widthMm: number;
  heightMm: number;
  island: number;
  cornerRadiusMm?: number;
}): PhoneBackGeometry {
  const island: MmRect = {
    x: 5.0,
    y: 5.0,
    width: options.island,
    height: options.island + 2.4,
    cornerRadius: 6.2,
  };
  return buildApproxBack({
    slug: options.slug,
    widthMm: options.widthMm,
    heightMm: options.heightMm,
    cornerRadiusMm: options.cornerRadiusMm ?? 10,
    island,
    lenses: [
      { cx: island.x + 9.2, cy: island.y + 8.4, r: 6.1 },
      { cx: island.x + 9.2, cy: island.y + 19.4, r: 4.3 },
      { cx: island.x + 9.2, cy: island.y + 28.2, r: 3.3 },
      { cx: island.x + 21.6, cy: island.y + 8.6, r: 3.2 },
    ],
    flash: {
      x: island.x + 19.4,
      y: island.y + 18.6,
      width: 4.2,
      height: 4.2,
    },
  });
}

export function squareIsland(options: {
  slug: string;
  widthMm: number;
  heightMm: number;
  island: number;
  lenses: Array<{ dx: number; dy: number; r: number }>;
  flash?: { dx: number; dy: number; size: number };
  lidar?: { dx: number; dy: number; r: number };
  cornerRadiusMm?: number;
  islandRadius?: number;
  logo?: MmCircle;
}): PhoneBackGeometry {
  const island: MmRect = {
    x: 5.0,
    y: 5.0,
    width: options.island,
    height: options.island,
    cornerRadius: options.islandRadius ?? 7.2,
  };
  return buildApproxBack({
    slug: options.slug,
    widthMm: options.widthMm,
    heightMm: options.heightMm,
    cornerRadiusMm: options.cornerRadiusMm ?? 10,
    island,
    lenses: options.lenses.map((lens) => ({
      cx: island.x + lens.dx,
      cy: island.y + lens.dy,
      r: lens.r,
    })),
    flash: options.flash
      ? {
          x: island.x + options.flash.dx,
          y: island.y + options.flash.dy,
          width: options.flash.size,
          height: options.flash.size,
        }
      : undefined,
    lidar: options.lidar
      ? {
          cx: island.x + options.lidar.dx,
          cy: island.y + options.lidar.dy,
          r: options.lidar.r,
        }
      : undefined,
    logo: options.logo,
  });
}

export function circleIsland(options: {
  slug: string;
  widthMm: number;
  heightMm: number;
  diameter: number;
  lenses: Array<{ dx: number; dy: number; r: number }>;
  flash?: { dx: number; dy: number; size: number };
  cornerRadiusMm?: number;
}): PhoneBackGeometry {
  return squareIsland({
    ...options,
    island: options.diameter,
    islandRadius: options.diameter / 2,
  });
}

export function singleLens(options: {
  slug: string;
  widthMm: number;
  heightMm: number;
  cx: number;
  cy: number;
  r: number;
  flash?: MmRect;
  cornerRadiusMm?: number;
  logo?: MmCircle;
}): PhoneBackGeometry {
  return buildApproxBack({
    slug: options.slug,
    widthMm: options.widthMm,
    heightMm: options.heightMm,
    cornerRadiusMm: options.cornerRadiusMm ?? 10,
    lenses: [{ cx: options.cx, cy: options.cy, r: options.r }],
    flash: options.flash,
    logo: options.logo,
  });
}

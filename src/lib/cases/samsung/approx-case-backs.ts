import type { MmCircle, MmRect, PhoneBackGeometry } from "../types";

/** Extra millimetres around every camera circle so the case lip clears the bump. */
const CASE_CLEARANCE_MM = 1.2;

const PRINT_SAFE = { top: 0.05, right: 0.04, bottom: 0.06, left: 0.04 } as const;

type Box = { x: number; y: number; width: number; height: number };

type ApproxBackInput = {
  slug: string;
  widthMm: number;
  heightMm: number;
  cornerRadiusMm: number;
  lenses: MmCircle[];
  flash?: MmRect;
  lidar?: MmCircle;
  island?: MmRect;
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

/**
 * Approximate millimetre backs for Samsung phones that have no GlassBack measurement.
 * One rounded rectangle holds every lens, flash, and sensor, matching the GlassBack case window.
 */
function buildApproxBack(input: ApproxBackInput): PhoneBackGeometry {
  const pads: Box[] = input.lenses.map((lens) => circleBox(lens, CASE_CLEARANCE_MM));
  if (input.flash) pads.push(circleBox(flashCircle(input.flash), CASE_CLEARANCE_MM));
  if (input.lidar) pads.push(circleBox(input.lidar, CASE_CLEARANCE_MM));
  if (input.island) pads.push(rectBox(input.island, 0.4));

  let module = pads[0]!;
  for (const pad of pads.slice(1)) module = unionBox(module, pad);
  module = fitBoxInBody(module, input.widthMm, input.heightMm);

  const islandRadius = input.island?.cornerRadius ?? 3;
  const cornerRadius = Math.min(
    islandRadius,
    module.width / 2,
    module.height / 2,
  );

  const inset = PRINT_SAFE;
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
    printSafeInsetMm: {
      top: round2(inset.top * input.heightMm),
      right: round2(inset.right * input.widthMm),
      bottom: round2(inset.bottom * input.heightMm),
      left: round2(inset.left * input.widthMm),
    },
  };
}

function isolatedTriple(options: {
  slug: string;
  widthMm: number;
  heightMm: number;
  lensR: number;
  spacing: number;
  flashSize: number;
}): PhoneBackGeometry {
  const cx = 5.2 + options.lensR + CASE_CLEARANCE_MM;
  const top = 5.2 + options.lensR + CASE_CLEARANCE_MM;
  const lenses: MmCircle[] = [0, 1, 2].map((index) => ({
    cx,
    cy: top + index * options.spacing,
    r: options.lensR,
  }));
  const flashX = cx + options.lensR + 2.4;
  const flashY = top + options.spacing * 0.45;
  return buildApproxBack({
    slug: options.slug,
    widthMm: options.widthMm,
    heightMm: options.heightMm,
    cornerRadiusMm: 10,
    lenses,
    flash: {
      x: flashX,
      y: flashY,
      width: options.flashSize,
      height: options.flashSize,
    },
  });
}

function pillIsland(options: {
  slug: string;
  widthMm: number;
  heightMm: number;
  islandW: number;
  islandH: number;
  lensR: number;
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
  const lenses: MmCircle[] = [0, 1, 2].map((index) => ({
    cx,
    cy: island.y + inset + (span * index) / 2,
    r: options.lensR,
  }));
  return buildApproxBack({
    slug: options.slug,
    widthMm: options.widthMm,
    heightMm: options.heightMm,
    cornerRadiusMm: 10,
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

function quadIsland(options: {
  slug: string;
  widthMm: number;
  heightMm: number;
  island: number;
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
    cornerRadiusMm: 10,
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

function contourTriple(options: {
  slug: string;
  widthMm: number;
  heightMm: number;
  islandW: number;
  islandH: number;
  lensRadii: [number, number, number];
  flashSize: number;
  cornerRadiusMm: number;
}): PhoneBackGeometry {
  const island: MmRect = {
    x: 1.1,
    y: 1.2,
    width: options.islandW,
    height: options.islandH,
    cornerRadius: 8.2,
  };
  const cx = island.x + island.width / 2;
  const topPad = options.lensRadii[0] + 2.1;
  const bottomPad = options.lensRadii[2] + 2.1;
  const span = island.height - topPad - bottomPad;
  const lenses: MmCircle[] = options.lensRadii.map((r, index) => ({
    cx,
    cy: island.y + topPad + (span * index) / 2,
    r,
  }));
  return buildApproxBack({
    slug: options.slug,
    widthMm: options.widthMm,
    heightMm: options.heightMm,
    cornerRadiusMm: options.cornerRadiusMm,
    island,
    lenses,
    flash: {
      x: island.x + island.width + 1.7,
      y: island.y + 3.6,
      width: options.flashSize,
      height: options.flashSize,
    },
  });
}

export const APPROX_CASE_BACKS: Record<string, PhoneBackGeometry> = {
  "galaxy-a56": pillIsland({
    slug: "galaxy-a56",
    widthMm: 77.5,
    heightMm: 162.2,
    islandW: 16.2,
    islandH: 40.4,
    lensR: 5.3,
  }),
  "galaxy-a55": isolatedTriple({
    slug: "galaxy-a55",
    widthMm: 77.4,
    heightMm: 161.1,
    lensR: 6.0,
    spacing: 14.2,
    flashSize: 3.6,
  }),
  "galaxy-a54": isolatedTriple({
    slug: "galaxy-a54",
    widthMm: 76.7,
    heightMm: 158.2,
    lensR: 6.0,
    spacing: 14.0,
    flashSize: 3.6,
  }),
  "galaxy-a53": quadIsland({
    slug: "galaxy-a53",
    widthMm: 74.8,
    heightMm: 159.6,
    island: 30.2,
  }),
  "galaxy-a36": pillIsland({
    slug: "galaxy-a36",
    widthMm: 78.2,
    heightMm: 162.9,
    islandW: 16.0,
    islandH: 40.0,
    lensR: 5.2,
  }),
  "galaxy-a35": isolatedTriple({
    slug: "galaxy-a35",
    widthMm: 78.0,
    heightMm: 161.7,
    lensR: 6.0,
    spacing: 14.2,
    flashSize: 3.6,
  }),
  "galaxy-a34": isolatedTriple({
    slug: "galaxy-a34",
    widthMm: 78.1,
    heightMm: 161.3,
    lensR: 5.9,
    spacing: 14.0,
    flashSize: 3.5,
  }),
  "galaxy-a33": quadIsland({
    slug: "galaxy-a33",
    widthMm: 74.0,
    heightMm: 159.7,
    island: 29.4,
  }),
  "galaxy-a26": pillIsland({
    slug: "galaxy-a26",
    widthMm: 77.5,
    heightMm: 164.0,
    islandW: 16.0,
    islandH: 39.6,
    lensR: 5.1,
  }),
  "galaxy-a25": isolatedTriple({
    slug: "galaxy-a25",
    widthMm: 76.5,
    heightMm: 161.0,
    lensR: 5.8,
    spacing: 13.8,
    flashSize: 3.5,
  }),
  "galaxy-a16": isolatedTriple({
    slug: "galaxy-a16",
    widthMm: 77.9,
    heightMm: 164.4,
    lensR: 5.5,
    spacing: 13.4,
    flashSize: 3.4,
  }),
  "galaxy-a15": isolatedTriple({
    slug: "galaxy-a15",
    widthMm: 76.8,
    heightMm: 160.1,
    lensR: 5.5,
    spacing: 13.2,
    flashSize: 3.4,
  }),
  "galaxy-s22-ultra": buildApproxBack({
    slug: "galaxy-s22-ultra",
    widthMm: 77.9,
    heightMm: 163.3,
    cornerRadiusMm: 2.0,
    lenses: [
      { cx: 14.4, cy: 12.2, r: 7.4 },
      { cx: 14.3, cy: 30.2, r: 7.4 },
      { cx: 14.3, cy: 48.4, r: 7.4 },
      { cx: 31.4, cy: 30.3, r: 4.9 },
    ],
    flash: { x: 29.5, y: 19.2, width: 3.9, height: 3.9 },
    lidar: { cx: 31.4, cy: 12.0, r: 4.8 },
  }),
  "galaxy-s22-plus": contourTriple({
    slug: "galaxy-s22-plus",
    widthMm: 75.8,
    heightMm: 157.4,
    islandW: 21.6,
    islandH: 49.7,
    lensRadii: [5.5, 6.6, 5.3],
    flashSize: 4.0,
    cornerRadiusMm: 10,
  }),
  "galaxy-s22": contourTriple({
    slug: "galaxy-s22",
    widthMm: 70.6,
    heightMm: 146.0,
    islandW: 21.3,
    islandH: 49.6,
    lensRadii: [5.4, 6.5, 5.2],
    flashSize: 3.9,
    cornerRadiusMm: 10,
  }),
  "galaxy-s21-ultra": buildApproxBack({
    slug: "galaxy-s21-ultra",
    widthMm: 75.6,
    heightMm: 165.1,
    cornerRadiusMm: 9.2,
    island: { x: 0.5, y: 0.5, width: 37.4, height: 54.2, cornerRadius: 9.0 },
    lenses: [
      { cx: 13.6, cy: 12.4, r: 5.5 },
      { cx: 13.8, cy: 27.2, r: 8.3 },
      { cx: 13.6, cy: 43.6, r: 6.5 },
      { cx: 29.8, cy: 43.4, r: 5.3 },
    ],
    flash: { x: 27.6, y: 25.4, width: 4.3, height: 4.3 },
    lidar: { cx: 29.8, cy: 12.2, r: 3.4 },
  }),
  "galaxy-s21-plus": contourTriple({
    slug: "galaxy-s21-plus",
    widthMm: 75.6,
    heightMm: 161.5,
    islandW: 22.0,
    islandH: 50.4,
    lensRadii: [5.6, 6.0, 5.8],
    flashSize: 4.0,
    cornerRadiusMm: 10,
  }),
  "galaxy-s21": contourTriple({
    slug: "galaxy-s21",
    widthMm: 71.2,
    heightMm: 151.7,
    islandW: 21.5,
    islandH: 49.8,
    lensRadii: [5.5, 5.9, 5.7],
    flashSize: 3.9,
    cornerRadiusMm: 10,
  }),
  "galaxy-s21-fe": contourTriple({
    slug: "galaxy-s21-fe",
    widthMm: 74.5,
    heightMm: 155.7,
    islandW: 21.2,
    islandH: 48.8,
    lensRadii: [5.3, 5.8, 5.2],
    flashSize: 3.8,
    cornerRadiusMm: 10,
  }),
};

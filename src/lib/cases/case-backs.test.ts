import assert from "node:assert/strict";
import test from "node:test";

import { PHONE_MODELS } from "./brands.static";
import { GLASSBACK_CASE_BACKS } from "./glassback/case-backs.generated";
import { toCaseGeometry } from "./glassback/to-case-geometry";
import { validateModelGeometry } from "./phone-back";
import { APPROX_CASE_BACKS } from "./samsung/approx-case-backs";
import { getSeriesForBrand } from "./series";
import type { MmCircle, MmRect } from "./types";

const PRINT_SAFE = { top: 0.05, right: 0.04, bottom: 0.06, left: 0.04 } as const;

function circleInside(circle: MmCircle, rect: MmRect): boolean {
  return (
    circle.cx - circle.r >= rect.x - 0.05 &&
    circle.cy - circle.r >= rect.y - 0.05 &&
    circle.cx + circle.r <= rect.x + rect.width + 0.05 &&
    circle.cy + circle.r <= rect.y + rect.height + 0.05
  );
}

function rectInside(inner: MmRect, outer: MmRect): boolean {
  return (
    inner.x >= outer.x - 0.05 &&
    inner.y >= outer.y - 0.05 &&
    inner.x + inner.width <= outer.x + outer.width + 0.05 &&
    inner.y + inner.height <= outer.y + outer.height + 0.05
  );
}

test("fold phones are not in the catalog", () => {
  assert.equal(
    PHONE_MODELS.some((model) => /z-fold|z-flip/.test(model.slug)),
    false,
  );
  assert.equal(
    getSeriesForBrand("samsung").some((series) => /z-fold|z-flip/.test(series.slug)),
    false,
  );
});

test("measured case windows keep every camera inside one rectangle", () => {
  const slugs = Object.keys(GLASSBACK_CASE_BACKS);
  assert.ok(slugs.length >= 37);

  for (const slug of slugs) {
    const model = PHONE_MODELS.find((item) => item.slug === slug);
    assert.ok(model, slug);
    assert.equal(model.back?.chassisTemplate.startsWith("glassback:"), true);
    assert.deepEqual(validateModelGeometry(model), []);

    const back = model.back!;
    const module = back.camera.module;
    assert.ok(module.x >= -0.05 && module.y >= -0.05, slug);
    assert.ok(module.x + module.width <= model.widthMm + 0.05, slug);
    assert.ok(module.y + module.height <= model.heightMm + 0.05, slug);
    const shortSide = Math.min(module.width, module.height);
    const longSide = Math.max(module.width, module.height);
    assert.ok(module.cornerRadius! <= shortSide / 2 + 0.01, slug);
    assert.ok(
      longSide > shortSide + 1 || module.cornerRadius! < shortSide / 2 - 0.4,
      `${slug} camera window is a circle`,
    );

    for (const lens of back.camera.lenses) {
      assert.ok(circleInside(lens, module), `${slug} lens`);
    }
    if (back.camera.flash) assert.ok(rectInside(back.camera.flash, module), `${slug} flash`);
    if (back.camera.lidar) assert.ok(circleInside(back.camera.lidar, module), `${slug} lidar`);
  }
});

test("approximate Samsung backs keep every camera inside one rectangle", () => {
  const slugs = Object.keys(APPROX_CASE_BACKS);
  assert.equal(slugs.length, 19);

  for (const slug of slugs) {
    const model = PHONE_MODELS.find((item) => item.slug === slug);
    assert.ok(model, slug);
    assert.equal(model.back?.chassisTemplate, `approx:${slug}`);
    assert.deepEqual(validateModelGeometry(model), []);

    const back = model.back!;
    const module = back.camera.module;
    assert.ok(module.x >= -0.05 && module.y >= -0.05, slug);
    assert.ok(module.x + module.width <= model.widthMm + 0.05, slug);
    assert.ok(module.y + module.height <= model.heightMm + 0.05, slug);
    const shortSide = Math.min(module.width, module.height);
    const longSide = Math.max(module.width, module.height);
    assert.ok(module.cornerRadius! <= shortSide / 2 + 0.01, slug);
    assert.ok(
      longSide > shortSide + 1 || module.cornerRadius! < shortSide / 2 - 0.4,
      `${slug} camera window is a circle`,
    );

    for (const lens of back.camera.lenses) {
      assert.ok(circleInside(lens, module), `${slug} lens`);
    }
    if (back.camera.flash) assert.ok(rectInside(back.camera.flash, module), `${slug} flash`);
    if (back.camera.lidar) assert.ok(circleInside(back.camera.lidar, module), `${slug} lidar`);
  }
});

test("Galaxy A15 uses three isolated lenses, not the old dual template", () => {
  const model = PHONE_MODELS.find((item) => item.slug === "galaxy-a15")!;
  assert.equal(model.back?.camera.lenses.length, 3);
  const xs = model.back!.camera.lenses.map((lens) => lens.cx);
  assert.ok(Math.max(...xs) - Math.min(...xs) < 1);
  assert.ok(model.back!.camera.module.height > model.back!.camera.module.width);
});

test("Galaxy A53 uses a wide quad-camera island", () => {
  const back = PHONE_MODELS.find((item) => item.slug === "galaxy-a53")!.back!;
  assert.equal(back.camera.lenses.length, 4);
  assert.ok(back.camera.module.width > 26);
  assert.ok(Math.abs(back.camera.module.width - back.camera.module.height) < 8);
});

test("Galaxy A56 uses a tall pill camera window", () => {
  const back = PHONE_MODELS.find((item) => item.slug === "galaxy-a56")!.back!;
  assert.equal(back.camera.lenses.length, 3);
  assert.ok(back.camera.module.height > back.camera.module.width + 12);
});

test("Galaxy S22 body width matches the official 70.6 mm size", () => {
  const model = PHONE_MODELS.find((item) => item.slug === "galaxy-s22")!;
  assert.equal(model.widthMm, 70.6);
  assert.equal(model.heightMm, 146.0);
  assert.equal(model.back!.camera.lenses.length, 3);
  const xs = model.back!.camera.lenses.map((lens) => lens.cx);
  assert.ok(Math.max(...xs) - Math.min(...xs) < 1);
  assert.ok(model.back!.camera.module.height > model.back!.camera.module.width + 12);
});

test("Galaxy S21 and S21 FE use a tall vertical camera stack, not a square island", () => {
  for (const slug of ["galaxy-s21", "galaxy-s21-plus", "galaxy-s21-fe", "galaxy-s22-plus"]) {
    const back = PHONE_MODELS.find((item) => item.slug === slug)!.back!;
    assert.equal(back.camera.lenses.length, 3, slug);
    const xs = back.camera.lenses.map((lens) => lens.cx);
    assert.ok(Math.max(...xs) - Math.min(...xs) < 1, slug);
    assert.ok(back.camera.module.height > back.camera.module.width + 12, slug);
  }
});

test("Galaxy S21 Ultra keeps a wide contour camera window", () => {
  const back = PHONE_MODELS.find((item) => item.slug === "galaxy-s21-ultra")!.back!;
  assert.equal(back.camera.lenses.length, 4);
  assert.ok(back.camera.module.width > 30);
  assert.ok(back.camera.module.x < 3);
  assert.ok(back.camera.lidar);
  const left = back.camera.lenses.filter((lens) => lens.cx < 20).sort((a, b) => a.cy - b.cy);
  const right = back.camera.lenses.filter((lens) => lens.cx >= 20);
  assert.equal(left.length, 3);
  assert.equal(right.length, 1);
  assert.ok(left[1]!.r > left[0]!.r);
  assert.ok(left[2]!.r > left[0]!.r);
  assert.ok(back.camera.lidar!.cy < back.camera.flash!.y);
  assert.ok(back.camera.flash!.y < right[0]!.cy);
});

test("Galaxy S23 FE and S24 FE match official body sizes", () => {
  const s23fe = PHONE_MODELS.find((item) => item.slug === "galaxy-s23-fe")!;
  const s24fe = PHONE_MODELS.find((item) => item.slug === "galaxy-s24-fe")!;
  assert.equal(s23fe.widthMm, 76.5);
  assert.equal(s23fe.heightMm, 158.0);
  assert.equal(s24fe.widthMm, 77.3);
  assert.equal(s24fe.heightMm, 162.0);
  assert.deepEqual(validateModelGeometry(s23fe), []);
  assert.deepEqual(validateModelGeometry(s24fe), []);
});

test("Galaxy S22 Ultra keeps four isolated rings like later Ultras", () => {
  const back = PHONE_MODELS.find((item) => item.slug === "galaxy-s22-ultra")!.back!;
  assert.equal(back.camera.lenses.length, 4);
  const column = back.camera.lenses.slice(0, 3).map((lens) => lens.cx);
  assert.ok(Math.max(...column) - Math.min(...column) < 1);
  assert.ok(back.camera.module.height > back.camera.module.width);
});

test("Galaxy S25 uses one tall camera rectangle, not a side-by-side pair", () => {
  const back = PHONE_MODELS.find((model) => model.slug === "galaxy-s25")!.back!;
  assert.equal(back.camera.lenses.length, 3);
  const xs = back.camera.lenses.map((lens) => lens.cx);
  assert.ok(Math.max(...xs) - Math.min(...xs) < 1);
  assert.ok(back.camera.module.height > back.camera.module.width);
});

test("a phone without a camera island becomes a rounded rectangle", () => {
  const geometry = toCaseGeometry({
    slug: "sample",
    widthMm: 70,
    heightMm: 150,
    phone: {
      id: "sample",
      panels: [{ w: 68, h: 148, r: 8 }],
      lenses: [
        { kind: "wide", d: 12, x: 12, y: 14 },
        { kind: "flash", d: 4, x: 24, y: 14 },
      ],
      rects: [],
    },
    printSafeInsetRatio: PRINT_SAFE,
  });
  const module = geometry.camera.module;
  assert.equal(geometry.camera.lenses.length, 1);
  assert.ok(geometry.camera.flash);
  assert.ok(module.cornerRadius! <= 3);
  assert.ok(module.cornerRadius! < Math.min(module.width, module.height) / 2);
  assert.ok(circleInside(geometry.camera.lenses[0]!, module));
  assert.ok(rectInside(geometry.camera.flash!, module));
});

test("a MagSafe glass panel is not used as the camera window", () => {
  const geometry = toCaseGeometry({
    slug: "bar",
    widthMm: 72,
    heightMm: 150,
    phone: {
      id: "bar",
      panels: [{ w: 71, h: 149, r: 11 }],
      lenses: [
        { kind: "wide", d: 14, x: 14, y: 16 },
        { kind: "flash", d: 6, x: 40, y: 16 },
      ],
      rects: [
        { kind: "plateau", x: 4, y: 5, w: 50, h: 30, r: 10, label: "Camera plateau" },
        {
          kind: "other",
          x: 4,
          y: 40,
          w: 50,
          h: 70,
          r: 12,
          label: "Ceramic Shield glass window (MagSafe)",
        },
      ],
    },
    printSafeInsetRatio: PRINT_SAFE,
  });
  assert.ok(geometry.camera.module.height < 40);
  assert.equal(geometry.camera.module.cornerRadius, 10);
});

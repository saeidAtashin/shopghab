import assert from "node:assert/strict";
import test from "node:test";
import { ZodError } from "zod";

import { assertHighlightLinks, toPublicHighlights, type HighlightLinkCatalog } from "./links";
import { highlightsDocumentSchema, parseHighlights, type HighlightDocument } from "./schema";

const catalog: HighlightLinkCatalog = {
  designs: [
    { id: "dsn_live", slug: "anar", status: "published", title: "انار" },
    { id: "dsn_draft", slug: "draft-case", status: "draft", title: "پیش‌نویس" },
  ],
  categories: [
    { slug: "iranian-art", name: "هنر ایرانی", status: "active" },
    { slug: "hidden", name: "مخفی", status: "inactive" },
  ],
  collections: [{ slug: "bestsellers", name: "پرفروش", status: "active" }],
  phoneBrands: [{ slug: "apple", name: "اپل" }],
};

function doc(link: HighlightDocument["highlights"][number]["slides"][number]["link"]): HighlightDocument {
  return {
    highlights: [
      {
        id: "hl_aabbccddeeff",
        title: "جدید",
        coverSrc: "/highlights/cover.webp",
        shape: "circle",
        enabled: true,
        slides: [
          {
            id: "sl_aabbccddeeff",
            kind: "image",
            src: "/highlights/slide.webp",
            link,
          },
        ],
      },
    ],
  };
}

test("missing or invalid highlight shape stays a circle without dropping the file", () => {
  const base = {
    id: "hl_aabbccddeeff",
    title: "قدیمی",
    coverSrc: "/highlights/cover.webp",
    enabled: true,
    slides: [{ id: "sl_aabbccddeeff", kind: "image" as const, src: "/highlights/slide.webp", link: { type: "none" as const } }],
  };
  const parsed = parseHighlights({
    highlights: [base, { ...base, id: "hl_112233445566", shape: "star" }, { ...base, id: "hl_223344556677", shape: "diamond" }],
  });
  assert.deepEqual(
    parsed.highlights.map((item) => item.shape),
    ["circle", "circle", "diamond"],
  );
  const visible = toPublicHighlights(parsed, catalog, () => true);
  assert.deepEqual(
    visible.map((item) => item.shape),
    ["circle", "circle", "diamond"],
  );
});

test("highlight defaults survive invalid files", () => {
  assert.deepEqual(parseHighlights(undefined), { highlights: [] });
  assert.deepEqual(parseHighlights({ highlights: "nope" }), { highlights: [] });
  assert.equal(highlightsDocumentSchema.safeParse({ highlights: [{ id: "bad" }] }).success, false);
});

test("highlight links accept published designs and internal pages only", () => {
  assert.equal(assertHighlightLinks(doc({ type: "none" }), catalog).highlights.length, 1);
  assert.doesNotThrow(() => assertHighlightLinks(doc({ type: "design", designId: "dsn_live" }), catalog));
  assert.doesNotThrow(() => assertHighlightLinks(doc({ type: "page", href: "/designs" }), catalog));
  assert.doesNotThrow(() =>
    assertHighlightLinks(doc({ type: "page", href: "/designs/category/iranian-art" }), catalog),
  );
  assert.doesNotThrow(() => assertHighlightLinks(doc({ type: "page", href: "/phones/apple" }), catalog));

  assert.throws(() => assertHighlightLinks(doc({ type: "design", designId: "dsn_draft" }), catalog), ZodError);
  assert.throws(() => assertHighlightLinks(doc({ type: "design", designId: "dsn_missing" }), catalog), ZodError);
  assert.throws(() => assertHighlightLinks(doc({ type: "page", href: "/admin" }), catalog), ZodError);
  assert.throws(
    () => assertHighlightLinks(doc({ type: "page", href: "/designs/category/hidden" }), catalog),
    ZodError,
  );
  assert.equal(
    highlightsDocumentSchema.safeParse(doc({ type: "page", href: "https://evil.example" })).success,
    false,
  );
});

test("public highlights drop missing files and hide unpublished design links", () => {
  const files = new Set(["/highlights/cover.webp", "/highlights/slide.webp", "/highlights/banner.webp"]);
  const source: HighlightDocument = {
    highlights: [
      {
        id: "hl_aabbccddeeff",
        title: "فروش",
        coverSrc: "/highlights/cover.webp",
        shape: "circle",
        enabled: true,
        slides: [
          { id: "sl_111111111111", kind: "image", src: "/highlights/missing.webp", link: { type: "none" } },
          {
            id: "sl_222222222222",
            kind: "banner",
            src: "/highlights/banner.webp",
            link: { type: "design", designId: "dsn_draft" },
            ctaLabel: "بخر",
          },
          {
            id: "sl_333333333333",
            kind: "image",
            src: "/highlights/slide.webp",
            link: { type: "design", designId: "dsn_live" },
          },
        ],
      },
      {
        id: "hl_ffffffffffff",
        title: "خاموش",
        coverSrc: "/highlights/cover.webp",
        shape: "circle",
        enabled: false,
        slides: [
          { id: "sl_444444444444", kind: "image", src: "/highlights/slide.webp", link: { type: "none" } },
        ],
      },
      {
        id: "hl_eeeeeeeeeeee",
        title: "بی‌فایل",
        coverSrc: "/highlights/gone.webp",
        shape: "circle",
        enabled: true,
        slides: [
          { id: "sl_555555555555", kind: "image", src: "/highlights/slide.webp", link: { type: "none" } },
        ],
      },
    ],
  };

  const visible = toPublicHighlights(source, catalog, (path) => files.has(path));
  assert.equal(visible.length, 1);
  assert.equal(visible[0]?.shape, "circle");
  assert.deepEqual(
    visible[0]?.slides.map((slide) => ({ id: slide.id, href: slide.href, ctaLabel: slide.ctaLabel })),
    [
      { id: "sl_222222222222", href: null, ctaLabel: null },
      { id: "sl_333333333333", href: "/designs/anar", ctaLabel: "مشاهده" },
    ],
  );
});

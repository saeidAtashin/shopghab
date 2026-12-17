import { z } from "zod";

import { PHONE_BRANDS } from "@/lib/cases/brands.static";
import type { DesignCatalog } from "@/lib/catalog/schema";

import type { HighlightDocument, HighlightLink, HighlightShape, HighlightSlide } from "./schema";

export type HighlightLinkCatalog = {
  designs: { id: string; slug: string; status: string; title?: string }[];
  categories: { slug: string; name?: string; status: string }[];
  collections: { slug: string; name?: string; status: string }[];
  phoneBrands: { slug: string; name?: string }[];
};

export type HighlightPageChoice = {
  href: string;
  label: string;
  group: string;
};

export type HighlightAdminChoices = {
  designs: { id: string; title: string; slug: string }[];
  pages: HighlightPageChoice[];
};

export type PublicHighlightSlide = {
  id: string;
  kind: HighlightSlide["kind"];
  src: string;
  durationMs: number | null;
  href: string | null;
  ctaLabel: string | null;
};

export type PublicHighlight = {
  id: string;
  title: string;
  coverSrc: string;
  shape: HighlightShape;
  slides: PublicHighlightSlide[];
};

const STATIC_PAGES: HighlightPageChoice[] = [
  { href: "/", label: "صفحه اصلی", group: "صفحه‌ها" },
  { href: "/designs", label: "طرح‌ها", group: "صفحه‌ها" },
  { href: "/create", label: "طراحی قاب", group: "صفحه‌ها" },
  { href: "/about-us", label: "درباره ما", group: "صفحه‌ها" },
  { href: "/contact", label: "تماس با ما", group: "صفحه‌ها" },
  { href: "/faq", label: "سوالات متداول", group: "صفحه‌ها" },
  { href: "/tracking", label: "پیگیری سفارش", group: "صفحه‌ها" },
];

const STATIC_HREFS = new Set(STATIC_PAGES.map((page) => page.href));
const SLUG = "[a-z0-9]+(?:[_-][a-z0-9]+)*";

export function highlightLinkCatalog(catalog: DesignCatalog): HighlightLinkCatalog {
  return {
    designs: catalog.designs.map((design) => ({
      id: design.id,
      slug: design.slug,
      status: design.status,
      title: design.title,
    })),
    categories: catalog.categories.map((category) => ({
      slug: category.slug,
      name: category.name,
      status: category.status,
    })),
    collections: catalog.collections.map((collection) => ({
      slug: collection.slug,
      name: collection.name,
      status: collection.status,
    })),
    phoneBrands: PHONE_BRANDS.map((brand) => ({ slug: brand.slug, name: brand.name })),
  };
}

export function highlightAdminChoices(catalog: DesignCatalog): HighlightAdminChoices {
  const source = highlightLinkCatalog(catalog);
  const pages = [...STATIC_PAGES];
  for (const category of source.categories) {
    if (category.status !== "active") continue;
    pages.push({
      href: `/designs/category/${category.slug}`,
      label: category.name || category.slug,
      group: "دسته‌ها",
    });
  }
  for (const collection of source.collections) {
    if (collection.status !== "active") continue;
    pages.push({
      href: `/designs/collection/${collection.slug}`,
      label: collection.name || collection.slug,
      group: "کالکشن‌ها",
    });
  }
  for (const brand of source.phoneBrands) {
    pages.push({
      href: `/phones/${brand.slug}`,
      label: brand.name || brand.slug,
      group: "برند گوشی",
    });
  }
  return {
    designs: source.designs
      .filter((design) => design.status === "published")
      .map((design) => ({ id: design.id, title: design.title || design.slug, slug: design.slug }))
      .sort((a, b) => a.title.localeCompare(b.title, "fa")),
    pages,
  };
}

export function pageLinkError(href: string, catalog: HighlightLinkCatalog): string | null {
  if (STATIC_HREFS.has(href)) return null;

  const category = href.match(new RegExp(`^/designs/category/(${SLUG})$`));
  if (category) {
    const row = catalog.categories.find((item) => item.slug === category[1]);
    if (!row) return "دسته پیدا نشد";
    if (row.status !== "active") return "دسته فعال نیست";
    return null;
  }

  const collection = href.match(new RegExp(`^/designs/collection/(${SLUG})$`));
  if (collection) {
    const row = catalog.collections.find((item) => item.slug === collection[1]);
    if (!row) return "کالکشن پیدا نشد";
    if (row.status !== "active") return "کالکشن فعال نیست";
    return null;
  }

  const phone = href.match(new RegExp(`^/phones/(${SLUG})$`));
  if (phone) {
    if (!catalog.phoneBrands.some((brand) => brand.slug === phone[1])) return "برند پیدا نشد";
    return null;
  }

  return "لینک صفحه مجاز نیست";
}

export function linkError(link: HighlightLink, catalog: HighlightLinkCatalog): string | null {
  if (link.type === "none") return null;
  if (link.type === "design") {
    const design = catalog.designs.find((item) => item.id === link.designId);
    if (!design || design.status !== "published") return "طرح منتشرشده پیدا نشد";
    return null;
  }
  return pageLinkError(link.href, catalog);
}

export function assertHighlightLinks(doc: HighlightDocument, catalog: HighlightLinkCatalog): HighlightDocument {
  for (const highlight of doc.highlights) {
    for (const slide of highlight.slides) {
      const message = linkError(slide.link, catalog);
      if (!message) continue;
      zFail(message);
    }
  }
  return doc;
}

export function toPublicHighlights(
  doc: HighlightDocument,
  catalog: HighlightLinkCatalog,
  fileExists: (publicPath: string) => boolean,
): PublicHighlight[] {
  const visible: PublicHighlight[] = [];
  for (const highlight of doc.highlights) {
    if (!highlight.enabled || !fileExists(highlight.coverSrc)) continue;
    const slides = highlight.slides.flatMap((slide) => {
      if (!fileExists(slide.src)) return [];
      const href = publicHref(slide.link, catalog);
      return [
        {
          id: slide.id,
          kind: slide.kind,
          src: slide.src,
          durationMs: slide.kind === "video" ? null : (slide.durationMs ?? 5000),
          href,
          ctaLabel: href ? slide.ctaLabel?.trim() || "مشاهده" : null,
        },
      ];
    });
    if (slides.length === 0) continue;
    visible.push({
      id: highlight.id,
      title: highlight.title,
      coverSrc: highlight.coverSrc,
      shape: highlight.shape,
      slides,
    });
  }
  return visible;
}

export function referencedHighlightPaths(doc: HighlightDocument): Set<string> {
  const paths = new Set<string>();
  for (const highlight of doc.highlights) {
    paths.add(highlight.coverSrc);
    for (const slide of highlight.slides) paths.add(slide.src);
  }
  return paths;
}

function publicHref(link: HighlightLink, catalog: HighlightLinkCatalog): string | null {
  if (link.type === "none") return null;
  if (link.type === "design") {
    const design = catalog.designs.find((item) => item.id === link.designId);
    if (!design || design.status !== "published" || !design.slug) return null;
    return `/designs/${design.slug}`;
  }
  if (pageLinkError(link.href, catalog)) return null;
  return link.href;
}

function zFail(message: string): never {
  const parsed = z.string().refine(() => false, message).safeParse("");
  if (!parsed.success) throw parsed.error;
  throw new Error(message);
}

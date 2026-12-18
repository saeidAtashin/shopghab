import type { BrowseShell } from "@/lib/catalog/browse";
import type { EditorDesignPicker } from "@/lib/catalog/editor-picker";
import { designHasProductMockup, selectProductImages } from "@/lib/mockups/display";
import { isCenterPlacement, type MockupPlacement } from "@/lib/mockups/focal";
import type { MockupRecord } from "@/lib/mockups/types";
import {
  suggestedCategorySeoDescription,
  suggestedCategoryIntro,
  suggestedCategorySeoTitle,
  suggestedCollectionSeoDescription,
  suggestedCollectionSeoTitle,
  suggestedDesignSeoDescription,
  suggestedDesignSeoTitle,
  categoryPageHeading,
} from "./seo-copy";
import { curatedCategorySeo } from "./category-seo-content";
import { categoryLabel, subcategoryLabel } from "@/lib/designed-categories";
import { designSlugBase } from "./design-autofill";
import {
  designPublicDescription,
  designPublicTitle,
  isFilenameDesignTitle,
} from "@/lib/seo/design-copy";

import {
  deriveSourceKey,
  normalizeSourceKey,
  randomCategoryId,
  randomDesignId,
  randomPrefixedId,
  stableCategoryId,
  stableDesignId,
  toPublicAssetPath,
} from "./ids";
import type {
  AttributeCreateInput,
  AttributeDeleteInput,
  AttributeGroupRecord,
  AttributeUpdateInput,
  AttributeValueRecord,
  CategoryRecord,
  CategoryWriteInput,
  CollectionRecord,
  CollectionWriteInput,
  DesignCatalog,
  DesignRecord,
  DesignWriteInput,
  PublicDesign,
} from "./schema";
import { toPublicDesign } from "./schema";

export class CatalogError extends Error {
  readonly status: number;

  constructor(message: string, status: number) {
    super(message);
    this.name = "CatalogError";
    this.status = status;
  }
}

export type CatalogSort = "featured" | "newest" | "title";

const LISTING_TOKEN = /^[A-Za-z0-9_-]{1,80}$/;

function parseListingTokens(raw: string | undefined, limit: number): string[] {
  if (!raw) return [];
  const tokens: string[] = [];
  const seen = new Set<string>();
  for (const part of raw.split(",")) {
    const token = part.trim();
    if (!LISTING_TOKEN.test(token) || seen.has(token)) continue;
    seen.add(token);
    tokens.push(token);
    if (tokens.length >= limit) break;
  }
  return tokens;
}

export function parsePublicListingQuery(params: {
  q?: string;
  sort?: string;
  page?: string;
  attr?: string;
  sub?: string;
}): {
  q: string;
  sort: CatalogSort;
  page: number;
  attr: string;
  attrs: string[];
  sub: string;
  subs: string[];
  noIndex: boolean;
} {
  const q = (params.q ?? "").trim().slice(0, 80);
  const attrs = parseListingTokens(params.attr, 20);
  const subs = parseListingTokens(params.sub, 20);
  const attr = attrs.join(",");
  const sub = subs.join(",");
  const sort: CatalogSort =
    params.sort === "newest" || params.sort === "title" || params.sort === "featured"
      ? params.sort
      : "featured";
  const parsedPage = Number.parseInt(params.page ?? "1", 10);
  const page = Number.isFinite(parsedPage) && parsedPage > 0 ? parsedPage : 1;
  const noIndex =
    q.length > 0 ||
    attr.length > 0 ||
    sub.length > 0 ||
    (typeof params.sort === "string" && params.sort !== "" && params.sort !== "featured");
  return { q, sort, page, attr, attrs, sub, subs, noIndex };
}

export type SyncReport = {
  created: string[];
  assetsUpdated: string[];
  editorialPreserved: string[];
  missingAssets: string[];
  duplicateSourceKeys: string[];
};

export type CatalogImportEntry = {
  sourceKey: string;
  templateSlug: string;
  categorySlug: string;
  subcategory: string;
  titleHint: string;
  descriptionHint: string;
  tagsHint: string[];
  imagePath: string;
  thumbnailPath: string;
  width: number;
  height: number;
  convertedAt?: string;
};

export type ManifestLikeEntry = {
  slug: string;
  category: string;
  subcategory: string;
  sourceFile: string;
  sourceKey?: string;
  outputPath: string;
  thumbnailPath: string;
  width: number;
  height: number;
  convertedAt?: string;
};

export type DesignedMetaLike = Record<
  string,
  { title?: string; description?: string; tags?: string[] }
>;

export function emptyCatalog(): DesignCatalog {
  return {
    version: 1,
    categories: [],
    designs: [],
    redirects: [],
    categoryRedirects: [],
    attributeGroups: [],
    attributeValues: [],
    collections: [],
  };
}

export function emptySyncReport(): SyncReport {
  return {
    created: [],
    assetsUpdated: [],
    editorialPreserved: [],
    missingAssets: [],
    duplicateSourceKeys: [],
  };
}

function cloneCatalog(catalog: DesignCatalog): DesignCatalog {
  return structuredClone(catalog);
}

export function titleFromBasename(filename: string): string {
  let slug = filename.replace(/\.(eps|jpe?g|jfif|png|webp|svg)$/i, "");
  slug = slug.split("/").pop() ?? slug;
  if (/^vecteezy_/i.test(slug)) {
    slug = slug.replace(/^vecteezy_/i, "");
    slug = slug.replace(/_\d+(-\d+)?$/, "");
    slug = slug.replace(/_+$/, "");
  }
  return slug
    .split("-")
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(" ");
}

export function manifestEntryToImport(
  entry: ManifestLikeEntry,
  meta: DesignedMetaLike,
): CatalogImportEntry {
  const metaEntry = meta[entry.slug] ?? {};
  const sourceKey = entry.sourceKey
    ? normalizeSourceKey(entry.sourceKey)
    : deriveSourceKey(entry.category, entry.sourceFile);
  const rawTitle = metaEntry.title?.trim() || titleFromBasename(entry.sourceFile);
  const tags =
    metaEntry.tags && metaEntry.tags.length > 0
      ? metaEntry.tags
      : [
          categoryLabel(entry.category),
          subcategoryLabel(entry.subcategory),
          "طراحی آماده",
        ];
  const title = designPublicTitle({
    title: rawTitle,
    slug: entry.slug,
    category: entry.category,
    tags,
    description: metaEntry.description ?? "",
  });
  const descriptionHint = metaEntry.description?.trim() || "";
  const shortDescription =
    descriptionHint && /[\u0600-\u06FF]/.test(descriptionHint)
      ? descriptionHint
      : designPublicDescription({
          title: rawTitle,
          slug: entry.slug,
          category: entry.category,
          tags,
          description: descriptionHint,
        });

  return {
    sourceKey,
    templateSlug: entry.slug,
    categorySlug: entry.category.trim().toLowerCase() || "general",
    subcategory: entry.subcategory,
    titleHint: title,
    descriptionHint: shortDescription,
    tagsHint: tags,
    imagePath: toPublicAssetPath(entry.outputPath),
    thumbnailPath: toPublicAssetPath(entry.thumbnailPath),
    width: entry.width,
    height: entry.height,
    convertedAt: entry.convertedAt,
  };
}

function findCategoryBySlug(catalog: DesignCatalog, slug: string): CategoryRecord | undefined {
  return catalog.categories.find((category) => category.slug === slug);
}

function ensureFolderCategory(
  catalog: DesignCatalog,
  slug: string,
  now: string,
): CategoryRecord {
  const existing = findCategoryBySlug(catalog, slug);
  if (existing) return existing;

  const name = categoryLabel(slug);
  const category: CategoryRecord = {
    id: stableCategoryId(slug),
    name,
    slug,
    parentId: null,
    description: `مجموعه طرح‌های ${name} برای چاپ روی قاب موبایل.`,
    seoTitle: "",
    seoDescription: "",
    coverImage: "",
    status: "active",
    sortOrder: 0,
    createdAt: now,
    updatedAt: now,
  };
  catalog.categories.push(category);
  return category;
}

function slugTaken(
  catalog: DesignCatalog,
  slug: string,
  ignoreDesignId?: string,
): boolean {
  if (catalog.designs.some((design) => design.slug === slug && design.id !== ignoreDesignId)) {
    return true;
  }
  return catalog.redirects.some(
    (redirect) => redirect.fromSlug === slug && redirect.designId !== ignoreDesignId,
  );
}

function availableSlug(catalog: DesignCatalog, base: string, ignoreDesignId?: string): string {
  const root = base || "design";
  let candidate = root;
  let suffix = 2;
  while (slugTaken(catalog, candidate, ignoreDesignId)) {
    candidate = `${root}-${suffix}`;
    suffix += 1;
  }
  return candidate;
}

function findDesignForImport(
  catalog: DesignCatalog,
  entry: CatalogImportEntry,
): DesignRecord | undefined {
  const sourceKey = normalizeSourceKey(entry.sourceKey).toLowerCase();
  const bySource = catalog.designs.find(
    (design) => normalizeSourceKey(design.sourceKey).toLowerCase() === sourceKey && sourceKey !== "",
  );
  if (bySource) return bySource;

  return catalog.designs.find(
    (design) =>
      design.templateSlug === entry.templateSlug ||
      design.legacySlug === entry.templateSlug ||
      design.slug === entry.templateSlug,
  );
}

function applyAssetFields(design: DesignRecord, entry: CatalogImportEntry, now: string): boolean {
  const next = {
    sourceKey: normalizeSourceKey(entry.sourceKey),
    templateSlug: entry.templateSlug,
    imagePath: entry.imagePath,
    thumbnailPath: entry.thumbnailPath,
    width: entry.width,
    height: entry.height,
    assetMissing: false,
  };
  const changed =
    design.sourceKey !== next.sourceKey ||
    design.templateSlug !== next.templateSlug ||
    design.imagePath !== next.imagePath ||
    design.thumbnailPath !== next.thumbnailPath ||
    design.width !== next.width ||
    design.height !== next.height ||
    design.assetMissing !== false;

  design.sourceKey = next.sourceKey;
  design.templateSlug = next.templateSlug;
  design.imagePath = next.imagePath;
  design.thumbnailPath = next.thumbnailPath;
  design.width = next.width;
  design.height = next.height;
  design.assetMissing = false;
  if (changed) design.updatedAt = now;
  return changed;
}

export function syncCatalog(
  catalog: DesignCatalog,
  entries: CatalogImportEntry[],
  options: { now?: string; defaultStatus?: "draft" | "published" } = {},
): { catalog: DesignCatalog; report: SyncReport } {
  const next = cloneCatalog(catalog);
  const report = emptySyncReport();
  if (entries.length === 0) {
    return { catalog: next, report };
  }

  const now = options.now ?? new Date().toISOString();
  const defaultStatus = options.defaultStatus ?? "draft";
  const seen = new Set<string>();
  const unique: CatalogImportEntry[] = [];

  for (const entry of entries) {
    const key = normalizeSourceKey(entry.sourceKey).toLowerCase();
    if (seen.has(key)) {
      report.duplicateSourceKeys.push(entry.sourceKey);
      continue;
    }
    seen.add(key);
    unique.push(entry);
  }

  for (const entry of unique) {
    const category = ensureFolderCategory(next, entry.categorySlug, now);
    const existing = findDesignForImport(next, entry);
    if (existing) {
      const changed = applyAssetFields(existing, entry, now);
      if (changed) report.assetsUpdated.push(existing.id);
      report.editorialPreserved.push(existing.id);
      continue;
    }

    const slug = availableSlug(next, entry.templateSlug);
    const createdAt = entry.convertedAt ?? now;
    const design: DesignRecord = {
      id: stableDesignId(entry.sourceKey),
      sourceKey: normalizeSourceKey(entry.sourceKey),
      legacySlug: entry.templateSlug,
      templateSlug: entry.templateSlug,
      imagePath: entry.imagePath,
      thumbnailPath: entry.thumbnailPath,
      width: entry.width,
      height: entry.height,
      title: entry.titleHint || entry.templateSlug,
      titleEn: "",
      slug,
      shortDescription: entry.descriptionHint,
      description: entry.descriptionHint,
      categoryIds: [category.id],
      tags: entry.tagsHint,
      colors: [],
      styles: [],
      attributeValueIds: [],
      collectionIds: [],
      alt: entry.titleHint,
      gallery: [],
      mockups: [],
      seoTitle: "",
      seoDescription: "",
      ogImage: "",
      status: defaultStatus,
      featured: false,
      sortOrder: next.designs.length,
      assetMissing: false,
      unedited: true,
      createdAt,
      updatedAt: now,
      publishedAt: defaultStatus === "published" ? createdAt : null,
    };
    next.designs.push(design);
    report.created.push(design.id);
  }

  for (const design of next.designs) {
    if (!design.sourceKey) continue;
    const key = normalizeSourceKey(design.sourceKey).toLowerCase();
    if (seen.has(key)) continue;
    if (!design.assetMissing) {
      design.assetMissing = true;
      design.updatedAt = now;
    }
    report.missingAssets.push(design.id);
  }

  return { catalog: next, report };
}

function assertCategoryIds(catalog: DesignCatalog, categoryIds: string[]): string[] {
  const unique = [...new Set(categoryIds)];
  for (const id of unique) {
    if (!catalog.categories.some((category) => category.id === id)) {
      throw new CatalogError("یکی از دسته‌های انتخاب‌شده وجود ندارد", 400);
    }
  }
  return unique;
}

function assertAttributeValueIds(catalog: DesignCatalog, ids: string[]): string[] {
  const unique = [...new Set(ids)];
  for (const id of unique) {
    if (!catalog.attributeValues.some((value) => value.id === id)) {
      throw new CatalogError("یکی از ویژگی‌های انتخاب‌شده وجود ندارد", 400);
    }
  }
  return unique;
}

function assertCollectionIds(catalog: DesignCatalog, ids: string[]): string[] {
  const unique = [...new Set(ids)];
  for (const id of unique) {
    if (!catalog.collections.some((collection) => collection.id === id)) {
      throw new CatalogError("یکی از کالکشن‌های انتخاب‌شده وجود ندارد", 400);
    }
  }
  return unique;
}

function assertDesignSlug(catalog: DesignCatalog, slug: string, ignoreDesignId?: string): void {
  if (slugTaken(catalog, slug, ignoreDesignId)) {
    throw new CatalogError("این اسلاگ قبلاً استفاده شده است", 409);
  }
}

export function changeDesignSlug(
  catalog: DesignCatalog,
  design: DesignRecord,
  nextSlug: string,
): void {
  if (nextSlug === design.slug) return;
  assertDesignSlug(catalog, nextSlug, design.id);

  catalog.redirects = catalog.redirects.filter(
    (redirect) => !(redirect.designId === design.id && redirect.fromSlug === nextSlug),
  );

  for (const redirect of catalog.redirects) {
    if (redirect.designId === design.id && redirect.toSlug === design.slug) {
      redirect.toSlug = nextSlug;
    }
  }

  const alreadyTracked = catalog.redirects.some(
    (redirect) => redirect.designId === design.id && redirect.fromSlug === design.slug,
  );
  if (!alreadyTracked) {
    catalog.redirects.push({
      fromSlug: design.slug,
      toSlug: nextSlug,
      designId: design.id,
    });
  }

  design.slug = nextSlug;
}

const MIGRATION_SLUG_MAX = 54;

/** Stock filenames, import hashes, and overlong URLs that should not be indexed as-is. */
export function isStockOrHashDesignSlug(slug: string): boolean {
  const value = slug.trim();
  if (value.length > 60) return true;
  if (/^vecteezy[_-]/i.test(value)) return true;
  if (/^design-[a-f0-9]{8,}$/i.test(value)) return true;
  if (/^[a-f0-9]{32}$/i.test(value)) return true;
  return false;
}

function capMigrationSlug(value: string): string {
  const cleaned = value.replace(/^-+|-+$/g, "");
  if (!cleaned) return "tarh-ghab";
  if (cleaned.length <= MIGRATION_SLUG_MAX) return cleaned;
  const sliced = cleaned.slice(0, MIGRATION_SLUG_MAX).replace(/-+$/, "");
  const hyphen = sliced.lastIndexOf("-");
  const candidate = (hyphen >= 12 ? sliced.slice(0, hyphen) : sliced).replace(/-+$/, "");
  return candidate || "tarh-ghab";
}

function persianSlugBase(design: DesignRecord, categoryName: string): string {
  const copy = {
    title: design.title,
    slug: design.slug,
    category: categoryName,
    tags: design.tags,
    description: design.description,
  };
  const titleForSlug = isFilenameDesignTitle(design.title)
    ? designPublicTitle(copy)
    : design.title;
  let base = capMigrationSlug(designSlugBase({ title: titleForSlug, titleEn: "" }));
  if (base === "design" || isStockOrHashDesignSlug(base)) {
    base = capMigrationSlug(designSlugBase({ title: designPublicTitle(copy), titleEn: "" }));
  }
  if (base === "design" || isStockOrHashDesignSlug(base)) {
    const token = design.id.replace(/[^a-z0-9]/gi, "").slice(-8).toLowerCase() || "ghab";
    base = capMigrationSlug(`tarh-ghab-${token}`);
  }
  return base;
}

/**
 * Rewrites published stock/hash slugs to a Latin reading of the Persian title.
 * Leaves templateSlug and legacySlug untouched. Safe to run more than once.
 */
export function migrateStockDesignSlugs(catalog: DesignCatalog, now = new Date().toISOString()): number {
  const categoriesById = new Map(catalog.categories.map((category) => [category.id, category]));
  let changed = 0;

  for (const design of catalog.designs) {
    if (design.status !== "published") continue;
    if (!isStockOrHashDesignSlug(design.slug)) continue;

    const categoryName =
      design.categoryIds
        .map((id) => categoriesById.get(id)?.name)
        .find((name) => Boolean(name)) ?? "";
    const templateSlug = design.templateSlug;
    const legacySlug = design.legacySlug;
    const next = availableSlug(catalog, persianSlugBase(design, categoryName), design.id);
    if (next === design.slug || isStockOrHashDesignSlug(next)) continue;

    changeDesignSlug(catalog, design, next);
    design.templateSlug = templateSlug;
    design.legacySlug = legacySlug;
    design.updatedAt = now;
    changed += 1;
  }

  return changed;
}

function applyStatus(design: DesignRecord, status: DesignRecord["status"], now: string): void {
  design.status = status;
  if (status === "published" && !design.publishedAt) {
    design.publishedAt = now;
  }
  design.updatedAt = now;
}

export function createDesign(
  catalog: DesignCatalog,
  input: DesignWriteInput,
  now = new Date().toISOString(),
): { catalog: DesignCatalog; design: DesignRecord } {
  const next = cloneCatalog(catalog);
  const slug = availableSlug(next, input.slug);
  const categoryIds = assertCategoryIds(next, input.categoryIds);
  const design: DesignRecord = {
    id: randomDesignId(),
    sourceKey: "",
    legacySlug: slug,
    templateSlug: input.templateSlug || slug,
    imagePath: input.imagePath,
    thumbnailPath: input.thumbnailPath || input.imagePath,
    width: 0,
    height: 0,
    title: input.title,
    titleEn: input.titleEn,
    slug,
    shortDescription: input.shortDescription,
    description: input.description,
    categoryIds,
    tags: input.tags,
    colors: input.colors,
    styles: input.styles,
    attributeValueIds: assertAttributeValueIds(next, input.attributeValueIds ?? []),
    collectionIds: assertCollectionIds(next, input.collectionIds ?? []),
    alt: input.alt || input.title,
    gallery: input.gallery.filter(Boolean),
    mockups: [],
    seoTitle: input.seoTitle,
    seoDescription: input.seoDescription,
    ogImage: input.ogImage,
    status: input.status,
    featured: input.featured,
    sortOrder: input.sortOrder,
    assetMissing: input.imagePath === "",
    unedited: false,
    createdAt: now,
    updatedAt: now,
    publishedAt: input.status === "published" ? now : null,
  };
  next.designs.push(design);
  return { catalog: next, design };
}

function clipText(value: string, max: number): string {
  const text = value.replace(/\s+/g, " ").trim();
  if (text.length <= max) return text;
  return text.slice(0, max).trimEnd();
}

export function forkDesignFromArtwork(
  catalog: DesignCatalog,
  sourceId: string,
  asset: { imagePath: string; thumbnailPath: string; width: number; height: number },
  now = new Date().toISOString(),
): { catalog: DesignCatalog; design: DesignRecord } {
  const source = catalog.designs.find((item) => item.id === sourceId);
  if (!source) throw new CatalogError("طرح پیدا نشد", 404);
  if (!asset.imagePath.startsWith("/designed/") || asset.imagePath.includes("..")) {
    throw new CatalogError("مسیر تصویر باید داخل /designed/ باشد", 400);
  }
  const title = clipText(`${source.title} (ویرایش)`, 200);
  const slugBase = source.slug ? `${source.slug}-edit` : "design-edit";
  const created = createDesign(
    catalog,
    {
      title,
      titleEn: clipText(source.titleEn, 200),
      slug: slugBase,
      shortDescription: clipText(source.shortDescription, 400),
      description: clipText(source.description, 8000),
      categoryIds: [...source.categoryIds],
      attributeValueIds: [...source.attributeValueIds],
      collectionIds: [...source.collectionIds],
      tags: [...source.tags],
      colors: [...source.colors],
      styles: [...source.styles],
      alt: clipText(source.alt || title, 300),
      imagePath: asset.imagePath,
      thumbnailPath: asset.thumbnailPath || asset.imagePath,
      gallery: [],
      seoTitle: clipText(source.seoTitle, 200),
      seoDescription: clipText(source.seoDescription, 320),
      ogImage: asset.imagePath,
      status: "published",
      featured: false,
      sortOrder: source.sortOrder,
      templateSlug: "",
    },
    now,
  );
  created.design.width = asset.width;
  created.design.height = asset.height;
  return created;
}

export function saveDesignPlacement(
  catalog: DesignCatalog,
  id: string,
  templateId: string,
  placement: MockupPlacement,
  mockup: MockupRecord,
  allowedTemplateIds: string[],
  now = new Date().toISOString(),
): { catalog: DesignCatalog; design: DesignRecord } {
  if (!allowedTemplateIds.includes(templateId)) {
    throw new CatalogError("این قالب برای طرح انتخاب نشده است", 400);
  }
  if (mockup.templateId !== templateId) {
    throw new CatalogError("خروجی موکاپ با قالب هم‌خوان نیست", 400);
  }
  const next = cloneCatalog(catalog);
  const design = next.designs.find((item) => item.id === id);
  if (!design) throw new CatalogError("طرح پیدا نشد", 404);
  const placements = { ...(design.placements ?? {}) };
  if (isCenterPlacement(placement)) delete placements[templateId];
  else placements[templateId] = placement;
  design.placements = Object.keys(placements).length > 0 ? placements : undefined;
  const index = design.mockups.findIndex((item) => item.templateId === templateId);
  if (index < 0) design.mockups.push(mockup);
  else design.mockups[index] = mockup;
  design.updatedAt = now;
  return { catalog: next, design };
}

export function updateDesign(
  catalog: DesignCatalog,
  id: string,
  input: DesignWriteInput,
  now = new Date().toISOString(),
): { catalog: DesignCatalog; design: DesignRecord } {
  const next = cloneCatalog(catalog);
  const design = next.designs.find((item) => item.id === id);
  if (!design) throw new CatalogError("طرح پیدا نشد", 404);

  changeDesignSlug(next, design, input.slug);
  design.title = input.title;
  design.titleEn = input.titleEn;
  design.shortDescription = input.shortDescription;
  design.description = input.description;
  design.categoryIds = assertCategoryIds(next, input.categoryIds);
  design.tags = input.tags;
  design.colors = input.colors;
  design.styles = input.styles;
  if (input.attributeValueIds !== undefined) {
    design.attributeValueIds = assertAttributeValueIds(next, input.attributeValueIds);
  }
  if (input.collectionIds !== undefined) {
    design.collectionIds = assertCollectionIds(next, input.collectionIds);
  }
  design.alt = input.alt;
  design.imagePath = input.imagePath;
  design.thumbnailPath = input.thumbnailPath || input.imagePath;
  design.gallery = input.gallery.filter(Boolean);
  design.seoTitle = input.seoTitle;
  design.seoDescription = input.seoDescription;
  design.ogImage = input.ogImage;
  design.featured = input.featured;
  design.sortOrder = input.sortOrder;
  design.templateSlug = input.templateSlug || design.templateSlug;
  design.assetMissing = input.imagePath === "";
  design.unedited = false;
  applyStatus(design, input.status, now);
  return { catalog: next, design };
}

export function updateDesignStatus(
  catalog: DesignCatalog,
  id: string,
  status: DesignRecord["status"],
  now = new Date().toISOString(),
): { catalog: DesignCatalog; design: DesignRecord } {
  const next = cloneCatalog(catalog);
  const design = next.designs.find((item) => item.id === id);
  if (!design) throw new CatalogError("طرح پیدا نشد", 404);
  applyStatus(design, status, now);
  return { catalog: next, design };
}

export function categoryCreatesCycle(
  categories: CategoryRecord[],
  categoryId: string,
  parentId: string | null,
): boolean {
  if (!parentId) return false;
  let current: string | null = parentId;
  const seen = new Set<string>();
  while (current) {
    if (current === categoryId) return true;
    if (seen.has(current)) return true;
    seen.add(current);
    const parent: CategoryRecord | undefined = categories.find((category) => category.id === current);
    current = parent?.parentId ?? null;
  }
  return false;
}

function assertParent(
  catalog: DesignCatalog,
  categoryId: string | null,
  parentId: string | null,
): void {
  if (!parentId) return;
  if (categoryId && parentId === categoryId) {
    throw new CatalogError("دسته نمی‌تواند والد خودش باشد", 400);
  }
  if (!catalog.categories.some((category) => category.id === parentId)) {
    throw new CatalogError("دسته والد پیدا نشد", 400);
  }
  if (categoryId && categoryCreatesCycle(catalog.categories, categoryId, parentId)) {
    throw new CatalogError("رابطه والد باعث حلقه در دسته‌ها می‌شود", 400);
  }
}

function assertCategorySlug(catalog: DesignCatalog, slug: string, ignoreId?: string): void {
  if (catalog.categories.some((category) => category.slug === slug && category.id !== ignoreId)) {
    throw new CatalogError("این اسلاگ دسته قبلاً استفاده شده است", 409);
  }
  if (
    catalog.categoryRedirects.some(
      (redirect) => redirect.fromSlug === slug && redirect.categoryId !== ignoreId,
    )
  ) {
    throw new CatalogError("این اسلاگ دسته قبلاً استفاده شده است", 409);
  }
}

function nextCategorySortOrder(catalog: DesignCatalog, parentId: string | null): number {
  const siblings = catalog.categories.filter((category) => category.parentId === parentId);
  return siblings.reduce((max, category) => Math.max(max, category.sortOrder), 0) + 10;
}

export function changeCategorySlug(
  catalog: DesignCatalog,
  category: CategoryRecord,
  nextSlug: string,
): void {
  if (nextSlug === category.slug) return;
  assertCategorySlug(catalog, nextSlug, category.id);

  catalog.categoryRedirects = catalog.categoryRedirects.filter(
    (redirect) => !(redirect.categoryId === category.id && redirect.fromSlug === nextSlug),
  );

  for (const redirect of catalog.categoryRedirects) {
    if (redirect.categoryId === category.id && redirect.toSlug === category.slug) {
      redirect.toSlug = nextSlug;
    }
  }

  const alreadyTracked = catalog.categoryRedirects.some(
    (redirect) => redirect.categoryId === category.id && redirect.fromSlug === category.slug,
  );
  if (!alreadyTracked) {
    catalog.categoryRedirects.push({
      fromSlug: category.slug,
      toSlug: nextSlug,
      categoryId: category.id,
    });
  }

  category.slug = nextSlug;
}

export function createCategory(
  catalog: DesignCatalog,
  input: CategoryWriteInput,
  now = new Date().toISOString(),
): { catalog: DesignCatalog; category: CategoryRecord } {
  const next = cloneCatalog(catalog);
  assertCategorySlug(next, input.slug);
  assertParent(next, null, input.parentId);
  const category: CategoryRecord = {
    id: randomCategoryId(),
    name: input.name,
    slug: input.slug,
    parentId: input.parentId,
    description: input.description,
    seoTitle: input.seoTitle,
    seoDescription: input.seoDescription,
    coverImage: input.coverImage,
    status: input.status,
    sortOrder: input.sortOrder ?? nextCategorySortOrder(next, input.parentId),
    createdAt: now,
    updatedAt: now,
  };
  next.categories.push(category);
  return { catalog: next, category };
}

export function updateCategory(
  catalog: DesignCatalog,
  id: string,
  input: CategoryWriteInput,
  now = new Date().toISOString(),
): { catalog: DesignCatalog; category: CategoryRecord } {
  const next = cloneCatalog(catalog);
  const category = next.categories.find((item) => item.id === id);
  if (!category) throw new CatalogError("دسته پیدا نشد", 404);
  assertParent(next, id, input.parentId);
  changeCategorySlug(next, category, input.slug);
  category.name = input.name;
  category.parentId = input.parentId;
  category.description = input.description;
  category.seoTitle = input.seoTitle;
  category.seoDescription = input.seoDescription;
  category.coverImage = input.coverImage;
  category.status = input.status;
  if (input.sortOrder !== undefined) category.sortOrder = input.sortOrder;
  category.updatedAt = now;
  return { catalog: next, category };
}

export function updateCategoryStatus(
  catalog: DesignCatalog,
  id: string,
  status: CategoryRecord["status"],
  now = new Date().toISOString(),
): { catalog: DesignCatalog; category: CategoryRecord } {
  const next = cloneCatalog(catalog);
  const category = next.categories.find((item) => item.id === id);
  if (!category) throw new CatalogError("دسته پیدا نشد", 404);
  category.status = status;
  category.updatedAt = now;
  return { catalog: next, category };
}

export function reorderCategories(
  catalog: DesignCatalog,
  items: { id: string; sortOrder: number }[],
  now = new Date().toISOString(),
): DesignCatalog {
  const next = cloneCatalog(catalog);
  for (const item of items) {
    const category = next.categories.find((entry) => entry.id === item.id);
    if (!category) throw new CatalogError("دسته پیدا نشد", 404);
    category.sortOrder = item.sortOrder;
    category.updatedAt = now;
  }
  return next;
}

export function descendantCategoryIds(catalog: DesignCatalog, rootId: string): Set<string> {
  const ids = new Set<string>([rootId]);
  let grew = true;
  while (grew) {
    grew = false;
    for (const category of catalog.categories) {
      if (category.parentId && ids.has(category.parentId) && !ids.has(category.id)) {
        ids.add(category.id);
        grew = true;
      }
    }
  }
  return ids;
}

export function isPublishedDesign(design: DesignRecord): boolean {
  return design.status === "published";
}

export function designHasImage(design: DesignRecord): boolean {
  return !design.assetMissing && design.imagePath.trim() !== "";
}

export function isPublicCatalogDesign(design: DesignRecord): boolean {
  return isPublishedDesign(design) && designHasProductMockup(design);
}

export function designMissingSeo(design: DesignRecord): boolean {
  return design.seoTitle.trim() === "" || design.seoDescription.trim() === "";
}

export type DesignQuery = {
  q?: string;
  categoryId?: string;
  status?: DesignRecord["status"] | "all";
  missingSeo?: boolean;
  missingImage?: boolean;
  unedited?: boolean;
  page?: number;
  pageSize?: number;
};

export function queryDesigns(catalog: DesignCatalog, query: DesignQuery = {}) {
  const q = query.q?.trim().toLowerCase() ?? "";
  const pageSize = query.pageSize ?? 20;
  const page = Math.max(1, query.page ?? 1);

  const filtered = catalog.designs.filter((design) => {
    if (query.status && query.status !== "all" && design.status !== query.status) return false;
    if (query.categoryId && !design.categoryIds.includes(query.categoryId)) return false;
    if (query.missingSeo && !designMissingSeo(design)) return false;
    if (query.missingImage && designHasImage(design)) return false;
    if (query.unedited && !design.unedited) return false;
    if (!q) return true;
    return (
      design.title.toLowerCase().includes(q) ||
      design.titleEn.toLowerCase().includes(q) ||
      design.slug.toLowerCase().includes(q) ||
      design.id.toLowerCase().includes(q)
    );
  });

  filtered.sort(
    query.categoryId
      ? compareCatalogDesigns
      : (a, b) => a.title.localeCompare(b.title, "fa"),
  );
  const total = filtered.length;
  const start = (page - 1) * pageSize;
  return {
    items: filtered.slice(start, start + pageSize),
    total,
    page,
    pageSize,
    pageCount: Math.max(1, Math.ceil(total / pageSize)),
  };
}

export type PublicDesignQuery = {
  categoryId?: string;
  categoryIds?: string[];
  collectionId?: string;
  attributeValueId?: string;
  attributeValueIds?: string[];
  includeDescendants?: boolean;
  q?: string;
  sort?: CatalogSort;
  page?: number;
  pageSize?: number;
};

function selectedAttributeGroups(catalog: DesignCatalog, ids: string[]): Map<string, Set<string>> {
  const groups = new Map<string, Set<string>>();
  for (const id of ids) {
    const value = catalog.attributeValues.find((item) => item.id === id);
    const key = value?.groupId ?? `missing:${id}`;
    const set = groups.get(key) ?? new Set<string>();
    set.add(id);
    groups.set(key, set);
  }
  return groups;
}

const COLOR_MODE_SLUGS = new Set(["single-color", "duo", "multicolor"]);

function attributeValueByGroupSlug(
  catalog: DesignCatalog,
  groupSlug: string,
  valueSlug: string,
): string | undefined {
  const group = catalog.attributeGroups.find((item) => item.slug === groupSlug);
  if (!group) return undefined;
  return catalog.attributeValues.find((item) => item.groupId === group.id && item.slug === valueSlug)?.id;
}

function designMatchesColorMode(
  design: DesignRecord,
  catalog: DesignCatalog,
  modeSlug: string,
  modeId: string,
): boolean {
  if (design.attributeValueIds.includes(modeId)) return true;
  if (modeSlug === "single-color") {
    const monoId = attributeValueByGroupSlug(catalog, "characteristics", "mono");
    return Boolean(monoId && design.attributeValueIds.includes(monoId));
  }
  return false;
}

function matchesColorsGroupSelection(
  design: DesignRecord,
  catalog: DesignCatalog,
  selectedIds: Set<string>,
): boolean {
  const modes: { id: string; slug: string }[] = [];
  const hues: string[] = [];
  for (const id of selectedIds) {
    const value = catalog.attributeValues.find((item) => item.id === id);
    if (!value) {
      hues.push(id);
      continue;
    }
    if (COLOR_MODE_SLUGS.has(value.slug)) modes.push({ id: value.id, slug: value.slug });
    else hues.push(value.id);
  }

  if (modes.length > 0) {
    const modeOk = modes.some((mode) =>
      designMatchesColorMode(design, catalog, mode.slug, mode.id),
    );
    if (!modeOk) return false;
  }
  if (hues.length > 0) {
    if (!hues.some((id) => design.attributeValueIds.includes(id))) return false;
  }
  return true;
}

function matchesAttributeSelection(
  design: DesignRecord,
  catalog: DesignCatalog,
  groups: Map<string, Set<string>>,
): boolean {
  if (groups.size === 0) return true;
  const colorsGroupId = catalog.attributeGroups.find((group) => group.slug === "colors")?.id;
  for (const [groupId, ids] of groups) {
    if (colorsGroupId && groupId === colorsGroupId) {
      if (!matchesColorsGroupSelection(design, catalog, ids)) return false;
      continue;
    }
    if (![...ids].some((id) => design.attributeValueIds.includes(id))) return false;
  }
  return true;
}

function designMatchesPublicSearch(design: DesignRecord, catalog: DesignCatalog, q: string): boolean {
  if (
    design.title.toLowerCase().includes(q) ||
    design.titleEn.toLowerCase().includes(q) ||
    design.slug.toLowerCase().includes(q) ||
    design.shortDescription.toLowerCase().includes(q) ||
    design.description.toLowerCase().includes(q) ||
    design.tags.some((tag) => tag.toLowerCase().includes(q))
  ) {
    return true;
  }
  for (const categoryId of design.categoryIds) {
    const category = catalog.categories.find((item) => item.id === categoryId);
    if (category?.name.toLowerCase().includes(q) || category?.slug.toLowerCase().includes(q)) {
      return true;
    }
  }
  for (const valueId of design.attributeValueIds) {
    const value = catalog.attributeValues.find((item) => item.id === valueId);
    if (!value) continue;
    if (value.name.toLowerCase().includes(q) || value.slug.toLowerCase().includes(q)) return true;
    const group = catalog.attributeGroups.find((item) => item.id === value.groupId);
    if (group?.name.toLowerCase().includes(q)) return true;
  }
  return false;
}

export function compareCatalogDesigns(a: DesignRecord, b: DesignRecord): number {
  if (a.featured !== b.featured) return a.featured ? -1 : 1;
  if (a.sortOrder !== b.sortOrder) return a.sortOrder - b.sortOrder;
  const aTime = a.publishedAt ?? a.createdAt;
  const bTime = b.publishedAt ?? b.createdAt;
  return bTime.localeCompare(aTime);
}

function sortDesigns(designs: DesignRecord[], sort: CatalogSort): DesignRecord[] {
  const items = [...designs];
  if (sort === "title") {
    items.sort((a, b) => a.title.localeCompare(b.title, "fa"));
    return items;
  }
  if (sort === "newest") {
    items.sort((a, b) => {
      const aTime = a.publishedAt ?? a.createdAt;
      const bTime = b.publishedAt ?? b.createdAt;
      return bTime.localeCompare(aTime);
    });
    return items;
  }
  items.sort(compareCatalogDesigns);
  return items;
}

export function moveDesign(
  catalog: DesignCatalog,
  id: string,
  categoryId: string,
  direction: -1 | 1,
): DesignCatalog {
  const design = catalog.designs.find((item) => item.id === id);
  if (!design) throw new CatalogError("طرح پیدا نشد", 404);
  if (!design.categoryIds.includes(categoryId)) {
    throw new CatalogError("طرح در این دسته نیست", 400);
  }

  const ordered = catalog.designs
    .filter((item) => item.categoryIds.includes(categoryId))
    .sort(compareCatalogDesigns);
  const index = ordered.findIndex((item) => item.id === id);
  const target = index + direction;
  if (target < 0) throw new CatalogError("این طرح در ابتدای دسته است", 400);
  if (target >= ordered.length) throw new CatalogError("این طرح در انتهای دسته است", 400);
  const neighbor = ordered[target];
  if (!neighbor) throw new CatalogError("طرح پیدا نشد", 404);
  if (neighbor.featured !== design.featured) {
    throw new CatalogError(
      direction < 0 ? "این طرح در ابتدای دسته است" : "این طرح در انتهای دسته است",
      400,
    );
  }

  const next = cloneCatalog(catalog);
  const moved = next.designs.find((item) => item.id === id);
  const other = next.designs.find((item) => item.id === neighbor.id);
  if (!moved || !other) throw new CatalogError("طرح پیدا نشد", 404);

  const now = new Date().toISOString();
  if (moved.sortOrder === other.sortOrder) {
    const used = new Set(
      next.designs.filter((item) => item.id !== moved.id).map((item) => item.sortOrder),
    );
    let candidate = other.sortOrder + direction;
    while (used.has(candidate)) candidate += direction;
    if (!Number.isInteger(candidate) || candidate < 0 || candidate > 1_000_000) {
      throw new CatalogError("ترتیب قابل تغییر نیست", 400);
    }
    moved.sortOrder = candidate;
    moved.updatedAt = now;
    return next;
  }

  const current = moved.sortOrder;
  moved.sortOrder = other.sortOrder;
  other.sortOrder = current;
  moved.updatedAt = now;
  other.updatedAt = now;
  return next;
}

export function queryPublicDesigns(catalog: DesignCatalog, query: PublicDesignQuery = {}) {
  const pageSize = query.pageSize ?? 24;
  const page = Math.max(1, query.page ?? 1);
  const q = query.q?.trim().toLowerCase() ?? "";
  const categoryIds = new Set<string>();
  if (query.categoryIds && query.categoryIds.length > 0) {
    for (const id of query.categoryIds) {
      for (const descendant of descendantCategoryIds(catalog, id)) categoryIds.add(descendant);
    }
  } else if (query.categoryId) {
    const ids =
      query.includeDescendants === false
        ? [query.categoryId]
        : descendantCategoryIds(catalog, query.categoryId);
    for (const id of ids) categoryIds.add(id);
  }
  const scopedCategories = categoryIds.size > 0 ? categoryIds : null;
  const attributeIds = [
    ...(query.attributeValueIds ?? []),
    ...(query.attributeValueId ? [query.attributeValueId] : []),
  ];
  const attributeGroups = selectedAttributeGroups(catalog, attributeIds);

  const filtered = catalog.designs.filter((design) => {
    if (!isPublicCatalogDesign(design)) return false;
    if (scopedCategories && !design.categoryIds.some((id) => scopedCategories.has(id))) return false;
    if (query.collectionId && !design.collectionIds.includes(query.collectionId)) return false;
    if (!matchesAttributeSelection(design, catalog, attributeGroups)) return false;
    if (!q) return true;
    return designMatchesPublicSearch(design, catalog, q);
  });

  const sorted = sortDesigns(filtered, query.sort ?? "featured");
  const total = sorted.length;
  const pageCount = Math.max(1, Math.ceil(total / pageSize));
  const start = (page - 1) * pageSize;
  return {
    items: sorted.slice(start, start + pageSize).map(toPublicDesign),
    total,
    page,
    pageSize,
    pageCount,
  };
}

export function findPublishedDesign(catalog: DesignCatalog, slug: string): DesignRecord | undefined {
  return catalog.designs.find((design) => design.slug === slug && isPublicCatalogDesign(design));
}

export function findDesignBySlug(catalog: DesignCatalog, slug: string): DesignRecord | undefined {
  return catalog.designs.find((design) => design.slug === slug);
}

export function findRedirectTarget(catalog: DesignCatalog, slug: string): DesignRecord | undefined {
  const redirect = catalog.redirects.find((item) => item.fromSlug === slug);
  if (!redirect) return undefined;
  const design = catalog.designs.find((item) => item.id === redirect.designId);
  if (!design || !isPublicCatalogDesign(design)) return undefined;
  if (design.slug === slug) return undefined;
  return design;
}

export function compareCategories(a: CategoryRecord, b: CategoryRecord): number {
  if (a.sortOrder !== b.sortOrder) return a.sortOrder - b.sortOrder;
  return a.name.localeCompare(b.name, "fa");
}

export function activeCategories(catalog: DesignCatalog): CategoryRecord[] {
  return catalog.categories.filter((category) => category.status === "active").sort(compareCategories);
}

export function rootCategories(catalog: DesignCatalog): CategoryRecord[] {
  return activeCategories(catalog).filter((category) => !category.parentId);
}

export function indexableRootCategories(catalog: DesignCatalog): CategoryRecord[] {
  return rootCategories(catalog).filter((category) => isCategoryIndexable(catalog, category));
}

export function directDesignCount(catalog: DesignCatalog, categoryId: string): number {
  return catalog.designs.filter((design) => design.categoryIds.includes(categoryId)).length;
}

export function childCategories(catalog: DesignCatalog, parentId: string): CategoryRecord[] {
  return activeCategories(catalog).filter((category) => category.parentId === parentId);
}

export function categoryChain(catalog: DesignCatalog, category: CategoryRecord): CategoryRecord[] {
  const chain: CategoryRecord[] = [category];
  const seen = new Set<string>([category.id]);
  let current = category;
  while (current.parentId) {
    const parent = catalog.categories.find((item) => item.id === current.parentId);
    if (!parent || seen.has(parent.id)) break;
    seen.add(parent.id);
    chain.unshift(parent);
    current = parent;
  }
  return chain;
}

export function publishedCountForCategory(catalog: DesignCatalog, categoryId: string): number {
  const ids = descendantCategoryIds(catalog, categoryId);
  return catalog.designs.filter(
    (design) =>
      isPublicCatalogDesign(design) && design.categoryIds.some((id) => ids.has(id)),
  ).length;
}

export function isCategoryIndexable(catalog: DesignCatalog, category: CategoryRecord): boolean {
  return category.status === "active" && publishedCountForCategory(catalog, category.id) > 0;
}

export type PublicCategoryCard = {
  slug: string;
  name: string;
  href: string;
  image: string;
  count: number;
};

function categoryCover(cover: string): string {
  const trimmed = cover.trim();
  if (trimmed.startsWith("/designed/") && !trimmed.includes("..")) return trimmed;
  return "";
}

function publicDesignThumb(design: DesignRecord): string {
  const images = selectProductImages(design);
  return images.thumb.trim() || images.hero.trim();
}

function categoryCardImage(catalog: DesignCatalog, categoryId: string): string {
  const category = catalog.categories.find((item) => item.id === categoryId);
  const cover = category ? categoryCover(category.coverImage) : "";
  if (cover) return cover;
  const ids = descendantCategoryIds(catalog, categoryId);
  for (const design of catalog.designs) {
    if (!isPublicCatalogDesign(design)) continue;
    if (!design.categoryIds.some((id) => ids.has(id))) continue;
    const thumb = publicDesignThumb(design);
    if (thumb) return thumb;
  }
  return "";
}

const PUBLIC_ROOTS_LAST = ["islamic", "religion", "spiritual"];

function pinPublicRootOrder<T extends { slug: string }>(cards: T[]): T[] {
  const tail = new Set(PUBLIC_ROOTS_LAST);
  const head = cards.filter((card) => !tail.has(card.slug));
  const end = PUBLIC_ROOTS_LAST.flatMap((slug) => cards.filter((card) => card.slug === slug));
  return [...head, ...end];
}

export function publicCategoryCards(
  catalog: DesignCatalog,
  parentId: string | null,
): PublicCategoryCard[] {
  const categories =
    parentId === null ? rootCategories(catalog) : childCategories(catalog, parentId);
  const cards = categories
    .filter((category) => isCategoryIndexable(catalog, category))
    .map((category) => ({
      slug: category.slug,
      name: category.name,
      href: `/designs/category/${category.slug}`,
      image: categoryCardImage(catalog, category.id),
      count: publishedCountForCategory(catalog, category.id),
    }));
  return parentId === null ? pinPublicRootOrder(cards) : cards;
}

export type PublicFilterOption = {
  id: string;
  label: string;
  slug: string;
};

export type PublicFilterGroup = {
  id: string;
  label: string;
  slug: string;
  param: "sub" | "attr";
  options: PublicFilterOption[];
};

export function publicListingFilters(
  catalog: DesignCatalog,
  scope: { parentCategoryId?: string } = {},
): PublicFilterGroup[] {
  const scopeIds = scope.parentCategoryId
    ? descendantCategoryIds(catalog, scope.parentCategoryId)
    : null;
  const designs = catalog.designs.filter(
    (design) =>
      isPublicCatalogDesign(design) &&
      (!scopeIds || design.categoryIds.some((id) => scopeIds.has(id))),
  );
  const groups: PublicFilterGroup[] = [];
  if (scope.parentCategoryId) {
    const options = publicCategoryCards(catalog, scope.parentCategoryId).map((card) => ({
      id: card.slug,
      label: card.name,
      slug: card.slug,
    }));
    if (options.length > 0) {
      groups.push({ id: "sub", label: "زیردسته", slug: "sub", param: "sub", options });
    }
  }

  const used = new Set<string>();
  for (const design of designs) {
    for (const id of design.attributeValueIds) used.add(id);
  }
  const attributeGroups = [...catalog.attributeGroups].sort(
    (a, b) => a.sortOrder - b.sortOrder || a.name.localeCompare(b.name, "fa"),
  );
  for (const group of attributeGroups) {
    const options = catalog.attributeValues
      .filter((value) => {
        if (value.groupId !== group.id) return false;
        if (used.has(value.id)) return true;
        // Color modes stay discoverable for SEO/toolbar even before designs are tagged.
        return group.slug === "colors" && COLOR_MODE_SLUGS.has(value.slug);
      })
      .sort((a, b) => {
        if (group.slug === "colors") {
          const aMode = COLOR_MODE_SLUGS.has(a.slug) ? 0 : 1;
          const bMode = COLOR_MODE_SLUGS.has(b.slug) ? 0 : 1;
          if (aMode !== bMode) return aMode - bMode;
        }
        return a.sortOrder - b.sortOrder || a.name.localeCompare(b.name, "fa");
      })
      .map((value) => ({ id: value.id, label: value.name, slug: value.slug }));
    if (options.length === 0) continue;
    groups.push({ id: group.id, label: group.name, slug: group.slug, param: "attr", options });
  }
  return groups;
}

export function findCategoryRedirect(catalog: DesignCatalog, slug: string): CategoryRecord | undefined {
  const redirect = catalog.categoryRedirects.find((item) => item.fromSlug === slug);
  if (!redirect) return undefined;
  const category = catalog.categories.find((item) => item.id === redirect.categoryId);
  if (!category || category.status !== "active") return undefined;
  if (category.slug === slug) return undefined;
  return category;
}

export function isCollectionIndexable(catalog: DesignCatalog, collection: CollectionRecord): boolean {
  if (collection.status !== "active") return false;
  return catalog.designs.some(
    (design) => isPublicCatalogDesign(design) && design.collectionIds.includes(collection.id),
  );
}

export type PublicPickCard = {
  slug: string;
  title: string;
  href: string;
  image: string;
};

const PUBLIC_PICKS = [
  { slug: "bestsellers", title: "پرفروش‌ترین‌ها" },
  { slug: "popular", title: "پر بازدیدترین‌ها" },
  { slug: "shopghab-exclusive", title: "طرح‌های اختصاصی" },
] as const;

export function publicPickCards(catalog: DesignCatalog): PublicPickCard[] {
  const cards: PublicPickCard[] = [];
  for (const pick of PUBLIC_PICKS) {
    const collection = catalog.collections.find((item) => item.slug === pick.slug);
    if (!collection || !isCollectionIndexable(catalog, collection)) continue;
    let image = categoryCover(collection.coverImage);
    if (!image) {
      const design = catalog.designs.find(
        (item) => isPublicCatalogDesign(item) && item.collectionIds.includes(collection.id),
      );
      image = design ? publicDesignThumb(design) : "";
    }
    cards.push({
      slug: pick.slug,
      title: pick.title,
      href: `/designs/collection/${collection.slug}`,
      image,
    });
  }
  return cards;
}

export type PublicBrowseSection = {
  id: string;
  slug: string;
  title: string;
  href: string;
  count: number;
  designs: PublicDesign[];
};

export function publicBrowseSections(catalog: DesignCatalog, limit = 6): PublicBrowseSection[] {
  const sections: PublicBrowseSection[] = [];
  for (const card of publicCategoryCards(catalog, null)) {
    const category = catalog.categories.find((item) => item.slug === card.slug);
    if (!category) continue;
    const result = queryPublicDesigns(catalog, {
      categoryId: category.id,
      pageSize: limit,
      sort: "featured",
    });
    if (result.total === 0) continue;
    sections.push({
      id: category.id,
      slug: card.slug,
      title: card.name,
      href: card.href,
      count: card.count,
      designs: result.items,
    });
  }
  for (const pick of publicPickCards(catalog)) {
    const collection = catalog.collections.find((item) => item.slug === pick.slug);
    if (!collection) continue;
    const result = queryPublicDesigns(catalog, {
      collectionId: collection.id,
      pageSize: limit,
      sort: "featured",
    });
    if (result.total === 0) continue;
    sections.push({
      id: collection.id,
      slug: pick.slug,
      title: pick.title,
      href: pick.href,
      count: result.total,
      designs: result.items,
    });
  }
  return sections;
}

export function publicBrowseShell(catalog: DesignCatalog): BrowseShell {
  const categories = publicCategoryCards(catalog, null).map((card) => {
    const category = catalog.categories.find((item) => item.slug === card.slug);
    const children = category ? publicCategoryCards(catalog, category.id) : [];
    return {
      slug: card.slug,
      name: card.name,
      href: card.href,
      count: card.count,
      children: children.map((child) => ({
        slug: child.slug,
        name: child.name,
        href: child.href,
        count: child.count,
      })),
    };
  });
  const groups = publicListingFilters(catalog)
    .filter((group) => group.param === "attr")
    .map((group) => ({
      id: group.id,
      label: group.label,
      slug: catalog.attributeGroups.find((item) => item.id === group.id)?.slug ?? group.id,
      options: group.options,
    }));
  return { categories, groups };
}

function editorArtworkPath(path: string): string {
  const trimmed = path.trim();
  if (trimmed.startsWith("/designed/") && !trimmed.includes("..") && !trimmed.includes("\\")) {
    return trimmed;
  }
  return "";
}

export function editorDesignPicker(catalog: DesignCatalog): EditorDesignPicker {
  const categories = publicCategoryCards(catalog, null).flatMap((card) => {
    const category = catalog.categories.find((item) => item.slug === card.slug);
    if (!category) return [];
    const children = publicCategoryCards(catalog, category.id).flatMap((childCard) => {
      const child = catalog.categories.find((item) => item.slug === childCard.slug);
      if (!child) return [];
      return [
        {
          id: child.id,
          slug: child.slug,
          name: child.name,
          count: childCard.count,
          matchIds: [...descendantCategoryIds(catalog, child.id)],
        },
      ];
    });
    return [
      {
        id: category.id,
        slug: category.slug,
        name: category.name,
        count: card.count,
        matchIds: [...descendantCategoryIds(catalog, category.id)],
        children,
      },
    ];
  });

  const groups = publicListingFilters(catalog)
    .filter((group) => group.param === "attr")
    .map((group) => ({
      id: group.id,
      slug: catalog.attributeGroups.find((item) => item.id === group.id)?.slug ?? group.id,
      label: group.label,
      options: group.options,
    }));

  const designs = catalog.designs.flatMap((design) => {
    if (!isPublicCatalogDesign(design)) return [];
    const src = editorArtworkPath(design.imagePath);
    if (!src) return [];
    const thumb = editorArtworkPath(design.thumbnailPath) || src;
    return [
      {
        id: design.id,
        title: design.title,
        thumb,
        src,
        width: design.width > 0 ? design.width : 1600,
        height: design.height > 0 ? design.height : 1600,
        categoryIds: design.categoryIds,
        attributeValueIds: design.attributeValueIds,
        search: [design.title, design.titleEn, design.slug, ...design.tags].join(" ").toLowerCase(),
        featured: design.featured,
        sortOrder: design.sortOrder,
        publishedAt: design.publishedAt ?? design.createdAt,
      },
    ];
  });

  return { categories, groups, designs };
}

export function relatedDesigns(
  catalog: DesignCatalog,
  design: DesignRecord,
  limit = 8,
): PublicDesign[] {
  const shared = new Set(design.categoryIds);
  const tagSet = new Set(design.tags.filter((tag) => tag !== "طراحی آماده"));
  const candidates = catalog.designs.filter(
    (item) => item.id !== design.id && isPublicCatalogDesign(item),
  );
  candidates.sort((a, b) => {
    const aScore =
      a.categoryIds.filter((id) => shared.has(id)).length * 2 +
      a.tags.filter((tag) => tagSet.has(tag)).length;
    const bScore =
      b.categoryIds.filter((id) => shared.has(id)).length * 2 +
      b.tags.filter((tag) => tagSet.has(tag)).length;
    if (aScore !== bScore) return bScore - aScore;
    return (b.publishedAt ?? b.createdAt).localeCompare(a.publishedAt ?? a.createdAt);
  });
  return candidates
    .filter((item) => {
      const sharesCategory = item.categoryIds.some((id) => shared.has(id));
      const sharesTag = item.tags.some((tag) => tagSet.has(tag));
      return sharesCategory || sharesTag;
    })
    .slice(0, limit)
    .map(toPublicDesign);
}

export type CatalogSitemapEntry = {
  path: string;
  changeFrequency: "weekly" | "monthly";
  priority: number;
  lastModified?: string;
};

export function attributeFilterPath(groupSlug: string, valueSlug: string): string {
  return `/designs/filter/${groupSlug}/${valueSlug}`;
}

export function isAttributeValueIndexable(catalog: DesignCatalog, valueId: string): boolean {
  return catalog.designs.some(
    (design) => isPublicCatalogDesign(design) && design.attributeValueIds.includes(valueId),
  );
}

export function indexableAttributeFilterPath(catalog: DesignCatalog, valueId: string): string | null {
  if (!isAttributeValueIndexable(catalog, valueId)) return null;
  const value = catalog.attributeValues.find((item) => item.id === valueId);
  const group = value ? catalog.attributeGroups.find((item) => item.id === value.groupId) : undefined;
  if (!value?.slug || !group?.slug) return null;
  return attributeFilterPath(group.slug, value.slug);
}

export function resolvePublicFilter(catalog: DesignCatalog, groupSlug: string, valueSlug: string) {
  const group = catalog.attributeGroups.find((item) => item.slug === groupSlug);
  if (!group) return null;
  const value = catalog.attributeValues.find((item) => item.groupId === group.id && item.slug === valueSlug);
  if (!value || !isAttributeValueIndexable(catalog, value.id)) return null;
  return { group, value };
}

export function cleanAttributeRedirect(
  catalog: DesignCatalog,
  query: ReturnType<typeof parsePublicListingQuery>,
): string | null {
  if (query.q || query.subs.length > 0 || query.attrs.length !== 1 || query.sort !== "featured" || query.page > 1) {
    return null;
  }
  return indexableAttributeFilterPath(catalog, query.attrs[0] ?? "");
}

export function cleanSubcategoryRedirect(
  query: ReturnType<typeof parsePublicListingQuery>,
  allowed: ReadonlySet<string>,
  currentPath: string,
): string | null {
  if (query.q || query.attrs.length > 0 || query.subs.length !== 1 || query.sort !== "featured" || query.page > 1) {
    return null;
  }
  const slug = query.subs[0];
  if (!slug || !allowed.has(slug)) return null;
  const path = `/designs/category/${slug}`;
  if (path === currentPath) return null;
  return path;
}

export function indexableCatalogPaths(catalog: DesignCatalog): CatalogSitemapEntry[] {
  const paths: CatalogSitemapEntry[] = [];
  for (const category of catalog.categories) {
    if (!isCategoryIndexable(catalog, category)) continue;
    paths.push({
      path: `/designs/category/${category.slug}`,
      changeFrequency: "weekly",
      priority: 0.7,
      lastModified: category.updatedAt,
    });
  }
  for (const design of catalog.designs) {
    if (!isPublicCatalogDesign(design)) continue;
    paths.push({
      path: `/designs/${design.slug}`,
      changeFrequency: "monthly",
      priority: 0.6,
      lastModified: design.updatedAt,
    });
  }
  for (const collection of catalog.collections) {
    if (!isCollectionIndexable(catalog, collection)) continue;
    paths.push({
      path: `/designs/collection/${collection.slug}`,
      changeFrequency: "weekly",
      priority: 0.5,
      lastModified: collection.updatedAt,
    });
  }
  for (const value of catalog.attributeValues) {
    const path = indexableAttributeFilterPath(catalog, value.id);
    if (!path) continue;
    paths.push({
      path,
      changeFrequency: "weekly",
      priority: 0.55,
      lastModified: value.updatedAt,
    });
  }
  return paths;
}

export function designSeoTitle(design: Pick<DesignRecord, "seoTitle" | "title">): string {
  const custom = design.seoTitle.trim();
  if (custom) return custom;
  return suggestedDesignSeoTitle(design.title);
}

export function designSeoDescription(
  design: Pick<DesignRecord, "seoDescription" | "title" | "slug" | "tags">,
  categoryName?: string,
): string {
  const custom = design.seoDescription.trim();
  if (custom) return custom;
  return suggestedDesignSeoDescription({
    title: design.title,
    slug: design.slug,
    categoryName,
    tags: design.tags,
  });
}

export function designOgImage(
  design: Pick<
    DesignRecord,
    "ogImage" | "thumbnailPath" | "imagePath" | "gallery" | "mockups" | "width" | "height" | "alt" | "title"
  >,
): string | undefined {
  const custom = design.ogImage.trim();
  if (custom) return custom;
  const hero = selectProductImages(design).hero.trim();
  return hero || undefined;
}

export function categorySeoTitle(
  category: Pick<CategoryRecord, "seoTitle" | "name" | "slug">,
  parentName?: string,
): string {
  const custom = category.seoTitle.trim();
  if (custom) return custom;
  const curated = curatedCategorySeo(category.slug);
  if (curated) return curated.seoTitle;
  return suggestedCategorySeoTitle(category.name, parentName);
}

export function categorySeoDescription(
  category: Pick<CategoryRecord, "seoDescription" | "name" | "slug">,
  parentName?: string,
): string {
  const custom = category.seoDescription.trim();
  if (custom) return custom;
  const curated = curatedCategorySeo(category.slug);
  if (curated) return curated.seoDescription;
  return suggestedCategorySeoDescription(category.name, category.slug, parentName);
}

export function categoryVisibleHeading(category: Pick<CategoryRecord, "name">): string {
  return categoryPageHeading(category.name);
}

export function categoryVisibleIntro(
  category: Pick<CategoryRecord, "description" | "name" | "slug">,
  parentName?: string,
): string {
  const custom = category.description.trim();
  if (custom) return custom;
  const curated = curatedCategorySeo(category.slug);
  if (curated) return curated.description;
  return suggestedCategoryIntro(category.name, parentName);
}

export function collectionSeoTitle(
  collection: Pick<CollectionRecord, "seoTitle" | "name" | "slug">,
): string {
  return collection.seoTitle.trim() || suggestedCollectionSeoTitle(collection.name, collection.slug);
}

export function collectionSeoDescription(
  collection: Pick<CollectionRecord, "seoDescription" | "name" | "slug">,
): string {
  const custom = collection.seoDescription.trim();
  if (custom) return custom;
  return suggestedCollectionSeoDescription(collection.name, collection.slug);
}

export function primaryCategory(
  catalog: DesignCatalog,
  design: Pick<DesignRecord, "categoryIds">,
): CategoryRecord | undefined {
  for (const id of design.categoryIds) {
    const category = catalog.categories.find((item) => item.id === id && item.status === "active");
    if (category) return category;
  }
  return undefined;
}

function uniqueAttributeSlug(siblings: { slug: string }[], base: string): string {
  const normalized = /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(base) ? base : "value";
  let slug = normalized;
  let n = 2;
  const taken = new Set(siblings.map((item) => item.slug));
  while (taken.has(slug)) {
    slug = `${normalized}-${n}`;
    n += 1;
  }
  return slug;
}

function assertCollectionSlug(catalog: DesignCatalog, slug: string, ignoreId?: string): void {
  if (catalog.collections.some((collection) => collection.slug === slug && collection.id !== ignoreId)) {
    throw new CatalogError("این اسلاگ کالکشن قبلاً استفاده شده است", 409);
  }
}

export function createAttributeWithResult(
  catalog: DesignCatalog,
  input: AttributeCreateInput,
  now = new Date().toISOString(),
): {
  catalog: DesignCatalog;
  group?: AttributeGroupRecord;
  value?: AttributeValueRecord;
} {
  const next = cloneCatalog(catalog);
  if (input.kind === "group") {
    if (next.attributeGroups.some((group) => group.slug === input.slug)) {
      throw new CatalogError("این اسلاگ گروه ویژگی قبلاً استفاده شده است", 409);
    }
    const sortOrder =
      input.sortOrder ??
      next.attributeGroups.reduce((max, group) => Math.max(max, group.sortOrder), 0) + 10;
    const group = {
      id: randomPrefixedId("grp"),
      name: input.name,
      slug: input.slug,
      sortOrder,
      createdAt: now,
      updatedAt: now,
    };
    next.attributeGroups.push(group);
    return { catalog: next, group };
  }

  if (!next.attributeGroups.some((group) => group.id === input.groupId)) {
    throw new CatalogError("گروه ویژگی پیدا نشد", 404);
  }
  const siblings = next.attributeValues.filter((value) => value.groupId === input.groupId);
  const id = randomPrefixedId("val");
  const value = {
    id,
    groupId: input.groupId,
    name: input.name,
    slug: uniqueAttributeSlug(siblings, `v-${id.slice(4)}`),
    sortOrder: input.sortOrder ?? siblings.reduce((max, value) => Math.max(max, value.sortOrder), 0) + 10,
    createdAt: now,
    updatedAt: now,
  };
  next.attributeValues.push(value);
  return { catalog: next, value };
}

export function createAttribute(
  catalog: DesignCatalog,
  input: AttributeCreateInput,
  now = new Date().toISOString(),
): DesignCatalog {
  return createAttributeWithResult(catalog, input, now).catalog;
}

export function updateAttribute(
  catalog: DesignCatalog,
  input: AttributeUpdateInput,
  now = new Date().toISOString(),
): DesignCatalog {
  const next = cloneCatalog(catalog);
  if (input.kind === "group") {
    const group = next.attributeGroups.find((item) => item.id === input.id);
    if (!group) throw new CatalogError("گروه ویژگی پیدا نشد", 404);
    if (next.attributeGroups.some((item) => item.slug === input.slug && item.id !== input.id)) {
      throw new CatalogError("این اسلاگ گروه ویژگی قبلاً استفاده شده است", 409);
    }
    group.name = input.name;
    group.slug = input.slug;
    group.updatedAt = now;
    return next;
  }

  const value = next.attributeValues.find((item) => item.id === input.id);
  if (!value) throw new CatalogError("مقدار ویژگی پیدا نشد", 404);
  value.name = input.name;
  value.updatedAt = now;
  return next;
}

export function deleteAttribute(catalog: DesignCatalog, input: AttributeDeleteInput): DesignCatalog {
  const next = cloneCatalog(catalog);
  if (input.kind === "value") {
    if (!next.attributeValues.some((item) => item.id === input.id)) {
      throw new CatalogError("مقدار ویژگی پیدا نشد", 404);
    }
    next.attributeValues = next.attributeValues.filter((item) => item.id !== input.id);
    for (const design of next.designs) {
      design.attributeValueIds = design.attributeValueIds.filter((id) => id !== input.id);
    }
    return next;
  }

  if (!next.attributeGroups.some((item) => item.id === input.id)) {
    throw new CatalogError("گروه ویژگی پیدا نشد", 404);
  }
  const removedValueIds = new Set(
    next.attributeValues.filter((item) => item.groupId === input.id).map((item) => item.id),
  );
  next.attributeGroups = next.attributeGroups.filter((item) => item.id !== input.id);
  next.attributeValues = next.attributeValues.filter((item) => item.groupId !== input.id);
  for (const design of next.designs) {
    design.attributeValueIds = design.attributeValueIds.filter((id) => !removedValueIds.has(id));
  }
  return next;
}

export function createCollection(
  catalog: DesignCatalog,
  input: CollectionWriteInput,
  now = new Date().toISOString(),
): { catalog: DesignCatalog; collection: CollectionRecord } {
  const next = cloneCatalog(catalog);
  assertCollectionSlug(next, input.slug);
  const collection: CollectionRecord = {
    id: randomPrefixedId("col"),
    name: input.name,
    slug: input.slug,
    description: input.description,
    seoTitle: input.seoTitle,
    seoDescription: input.seoDescription,
    coverImage: input.coverImage,
    status: input.status,
    sortOrder:
      input.sortOrder ?? next.collections.reduce((max, item) => Math.max(max, item.sortOrder), 0) + 10,
    createdAt: now,
    updatedAt: now,
  };
  next.collections.push(collection);
  return { catalog: next, collection };
}

export function updateCollection(
  catalog: DesignCatalog,
  id: string,
  input: CollectionWriteInput,
  now = new Date().toISOString(),
): { catalog: DesignCatalog; collection: CollectionRecord } {
  const next = cloneCatalog(catalog);
  const collection = next.collections.find((item) => item.id === id);
  if (!collection) throw new CatalogError("کالکشن پیدا نشد", 404);
  assertCollectionSlug(next, input.slug, id);
  collection.name = input.name;
  collection.slug = input.slug;
  collection.description = input.description;
  collection.seoTitle = input.seoTitle;
  collection.seoDescription = input.seoDescription;
  collection.coverImage = input.coverImage;
  collection.status = input.status;
  if (input.sortOrder !== undefined) collection.sortOrder = input.sortOrder;
  collection.updatedAt = now;
  return { catalog: next, collection };
}

import { randomBytes } from "node:crypto";

import { CatalogError } from "@/lib/catalog/logic";

import {
  albumCdHasImage,
  slugifyAlbumCd,
  type AlbumCdCatalog,
  type AlbumCdMockup,
  type AlbumCdProduct,
  type AlbumCdStatus,
  type AlbumCdWriteInput,
} from "./schema";

export { slugifyAlbumCd };

export function emptyAlbumCdCatalog(): AlbumCdCatalog {
  return { version: 1, products: [] };
}

export function cloneAlbumCdCatalog(catalog: AlbumCdCatalog): AlbumCdCatalog {
  return structuredClone(catalog);
}

export function randomAlbumCdId(): string {
  return `acd_${randomBytes(8).toString("hex")}`;
}

export function availableAlbumCdSlug(catalog: AlbumCdCatalog, desired: string, ignoreId?: string): string {
  const base = slugifyAlbumCd(desired) || "album";
  let slug = base;
  let n = 2;
  while (catalog.products.some((product) => product.slug === slug && product.id !== ignoreId)) {
    slug = `${base}-${n}`;
    n += 1;
  }
  return slug;
}

function applyStatus(product: AlbumCdProduct, status: AlbumCdStatus, now: string): void {
  if (status === "published" && !albumCdHasImage(product)) {
    throw new CatalogError("برای انتشار باید تصویر نمونه یا اصل داشته باشد", 400);
  }
  product.status = status;
  product.updatedAt = now;
  if (status === "published") {
    product.publishedAt = product.publishedAt ?? now;
  }
}

export function createAlbumCdProduct(
  catalog: AlbumCdCatalog,
  input: AlbumCdWriteInput,
  now = new Date().toISOString(),
  sourceKey = "",
): { catalog: AlbumCdCatalog; product: AlbumCdProduct } {
  const next = cloneAlbumCdCatalog(catalog);
  const slug = availableAlbumCdSlug(next, input.slug);
  const product: AlbumCdProduct = {
    id: randomAlbumCdId(),
    sourceKey,
    designId: "",
    title: input.title,
    slug,
    shortDescription: input.shortDescription,
    description: input.description,
    price: input.price,
    sampleImagePath: input.sampleImagePath,
    sampleThumbPath: input.sampleThumbPath || input.sampleImagePath,
    originalImagePath: input.originalImagePath,
    originalThumbPath: input.originalThumbPath || input.originalImagePath,
    gallery: input.gallery.filter(Boolean),
    mockups: [],
    alt: input.alt || input.title,
    seoTitle: input.seoTitle,
    seoDescription: input.seoDescription,
    status: "draft",
    sortOrder: input.sortOrder,
    createdAt: now,
    updatedAt: now,
    publishedAt: null,
  };
  applyStatus(product, input.status, now);
  next.products.push(product);
  return { catalog: next, product };
}

export function updateAlbumCdProduct(
  catalog: AlbumCdCatalog,
  id: string,
  input: AlbumCdWriteInput,
  now = new Date().toISOString(),
): { catalog: AlbumCdCatalog; product: AlbumCdProduct } {
  const next = cloneAlbumCdCatalog(catalog);
  const product = next.products.find((item) => item.id === id);
  if (!product) throw new CatalogError("محصول پیدا نشد", 404);

  product.slug = availableAlbumCdSlug(next, input.slug, id);
  product.title = input.title;
  product.shortDescription = input.shortDescription;
  product.description = input.description;
  product.price = input.price;
  product.sampleImagePath = input.sampleImagePath;
  product.sampleThumbPath = input.sampleThumbPath || input.sampleImagePath;
  product.originalImagePath = input.originalImagePath;
  product.originalThumbPath = input.originalThumbPath || input.originalImagePath;
  product.gallery = input.gallery.filter(Boolean);
  product.alt = input.alt || input.title;
  product.seoTitle = input.seoTitle;
  product.seoDescription = input.seoDescription;
  product.sortOrder = input.sortOrder;
  applyStatus(product, input.status, now);
  return { catalog: next, product };
}

export function updateAlbumCdStatus(
  catalog: AlbumCdCatalog,
  id: string,
  status: AlbumCdStatus,
  now = new Date().toISOString(),
): { catalog: AlbumCdCatalog; product: AlbumCdProduct } {
  const next = cloneAlbumCdCatalog(catalog);
  const product = next.products.find((item) => item.id === id);
  if (!product) throw new CatalogError("محصول پیدا نشد", 404);
  applyStatus(product, status, now);
  return { catalog: next, product };
}

export type AlbumCdQuery = {
  q?: string;
  status?: AlbumCdStatus | "all";
  page?: number;
  pageSize?: number;
};

export function queryAlbumCdProducts(catalog: AlbumCdCatalog, query: AlbumCdQuery = {}) {
  const q = query.q?.trim().toLowerCase() ?? "";
  const pageSize = query.pageSize ?? 20;
  const page = Math.max(1, query.page ?? 1);
  const filtered = catalog.products.filter((product) => {
    if (query.status && query.status !== "all" && product.status !== query.status) return false;
    if (!q) return true;
    return (
      product.title.toLowerCase().includes(q) ||
      product.slug.toLowerCase().includes(q) ||
      product.id.toLowerCase().includes(q)
    );
  });
  filtered.sort((a, b) => a.sortOrder - b.sortOrder || a.title.localeCompare(b.title, "fa"));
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

export function listPublishedAlbumCdProducts(catalog: AlbumCdCatalog): AlbumCdProduct[] {
  return catalog.products
    .filter((product) => product.status === "published" && albumCdHasImage(product))
    .sort((a, b) => a.sortOrder - b.sortOrder || a.title.localeCompare(b.title, "fa"));
}

export function findPublishedAlbumCdProduct(catalog: AlbumCdCatalog, slug: string): AlbumCdProduct | undefined {
  return listPublishedAlbumCdProducts(catalog).find((product) => product.slug === slug);
}

export function upsertImportedAlbumCdProduct(
  catalog: AlbumCdCatalog,
  sourceKey: string,
  images: {
    sampleImagePath: string;
    sampleThumbPath: string;
    originalImagePath: string;
    originalThumbPath: string;
  },
  now = new Date().toISOString(),
): { catalog: AlbumCdCatalog; product: AlbumCdProduct; created: boolean } {
  const next = cloneAlbumCdCatalog(catalog);
  const existing = next.products.find((product) => product.sourceKey === sourceKey);
  if (existing) {
    if (images.sampleImagePath) {
      existing.sampleImagePath = images.sampleImagePath;
      existing.sampleThumbPath = images.sampleThumbPath || images.sampleImagePath;
    }
    if (images.originalImagePath) {
      existing.originalImagePath = images.originalImagePath;
      existing.originalThumbPath = images.originalThumbPath || images.originalImagePath;
    }
    existing.updatedAt = now;
    return { catalog: next, product: existing, created: false };
  }

  const title = sourceKey.replace(/[-_]+/g, " ").trim() || sourceKey;
  const created = createAlbumCdProduct(
    next,
    {
      title,
      slug: availableAlbumCdSlug(next, slugifyAlbumCd(sourceKey) || "album"),
      shortDescription: "",
      description: "",
      price: 0,
      sampleImagePath: images.sampleImagePath,
      sampleThumbPath: images.sampleThumbPath,
      originalImagePath: images.originalImagePath,
      originalThumbPath: images.originalThumbPath,
      gallery: [],
      alt: title,
      seoTitle: "",
      seoDescription: "",
      status: "draft",
      sortOrder: next.products.length,
    },
    now,
    sourceKey,
  );
  return { catalog: created.catalog, product: created.product, created: true };
}

export function upsertGeneratedAlbumCdProduct(
  catalog: AlbumCdCatalog,
  input: {
    designId: string;
    title: string;
    slug: string;
    shortDescription: string;
    description: string;
    alt: string;
    mockups: AlbumCdMockup[];
    publish: boolean;
  },
  now = new Date().toISOString(),
): { catalog: AlbumCdCatalog; product: AlbumCdProduct; created: boolean } {
  const next = cloneAlbumCdCatalog(catalog);
  const sourceKey = `design:${input.designId}`;
  const hero = input.mockups[0];
  const second = input.mockups[1] ?? hero;
  const gallery = input.mockups.slice(1).map((mockup) => mockup.imagePath);
  const existing = next.products.find((product) => product.designId === input.designId || product.sourceKey === sourceKey);

  if (existing) {
    existing.designId = input.designId;
    existing.sourceKey = sourceKey;
    existing.mockups = input.mockups;
    if (hero) {
      existing.sampleImagePath = hero.imagePath;
      existing.sampleThumbPath = hero.thumbPath;
    }
    if (second) {
      existing.originalImagePath = second.imagePath;
      existing.originalThumbPath = second.thumbPath;
    }
    existing.gallery = gallery;
    existing.shortDescription = input.shortDescription;
    existing.description = input.description;
    existing.alt = input.alt || existing.alt;
    existing.updatedAt = now;
    if (input.publish && albumCdHasImage(existing) && existing.status !== "archived") {
      applyStatus(existing, "published", now);
    }
    return { catalog: next, product: existing, created: false };
  }

  const created = createAlbumCdProduct(
    next,
    {
      title: input.title,
      slug: availableAlbumCdSlug(next, input.slug || input.title),
      shortDescription: input.shortDescription,
      description: input.description,
      price: 0,
      sampleImagePath: hero?.imagePath ?? "",
      sampleThumbPath: hero?.thumbPath ?? "",
      originalImagePath: second?.imagePath ?? "",
      originalThumbPath: second?.thumbPath ?? "",
      gallery,
      alt: input.alt || input.title,
      seoTitle: "",
      seoDescription: "",
      status: input.publish ? "published" : "draft",
      sortOrder: next.products.length,
    },
    now,
    sourceKey,
  );
  created.product.designId = input.designId;
  created.product.mockups = input.mockups;
  return { catalog: created.catalog, product: created.product, created: true };
}

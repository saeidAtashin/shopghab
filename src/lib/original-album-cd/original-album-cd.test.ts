import assert from "node:assert/strict";
import test from "node:test";

import { CatalogError } from "@/lib/catalog/logic";

import {
  createAlbumCdProduct,
  emptyAlbumCdCatalog,
  findPublishedAlbumCdProduct,
  listPublishedAlbumCdProducts,
  updateAlbumCdProduct,
  updateAlbumCdStatus,
  upsertImportedAlbumCdProduct,
} from "./logic";
import { albumCdWriteSchema, parseAlbumCdCatalog } from "./schema";

function writeInput(overrides: Partial<ReturnType<typeof albumCdWriteSchema.parse>> = {}) {
  return albumCdWriteSchema.parse({
    title: "آلبوم شب",
    slug: "night-album",
    shortDescription: "چاپ روی سی‌دی و قاب",
    description: "پوستر روی سی‌دی، روی قاب و داخل قاب.",
    price: 250000,
    sampleImagePath: "/original-album-cd/night.webp",
    sampleThumbPath: "/original-album-cd/night.thumb.webp",
    originalImagePath: "/original-album-cd/night.original.webp",
    originalThumbPath: "/original-album-cd/night.original.thumb.webp",
    gallery: [],
    alt: "آلبوم شب",
    seoTitle: "",
    seoDescription: "",
    status: "draft",
    sortOrder: 0,
    ...overrides,
  });
}

test("empty catalog parses", () => {
  const catalog = parseAlbumCdCatalog({ version: 1, products: [] });
  assert.equal(catalog.products.length, 0);
});

test("image paths must stay inside /original-album-cd/", () => {
  assert.throws(() =>
    albumCdWriteSchema.parse({
      ...writeInput(),
      sampleImagePath: "/designed/night.webp",
    }),
  );
});

test("publishing requires an image", () => {
  const created = createAlbumCdProduct(
    emptyAlbumCdCatalog(),
    writeInput({ sampleImagePath: "", sampleThumbPath: "", originalImagePath: "", originalThumbPath: "" }),
  );
  assert.throws(() => updateAlbumCdStatus(created.catalog, created.product.id, "published"), CatalogError);
});

test("published products are listed and found by slug", () => {
  const created = createAlbumCdProduct(emptyAlbumCdCatalog(), writeInput({ status: "published" }));
  assert.equal(listPublishedAlbumCdProducts(created.catalog).length, 1);
  assert.equal(findPublishedAlbumCdProduct(created.catalog, "night-album")?.title, "آلبوم شب");
});

test("draft products stay off the public list", () => {
  const created = createAlbumCdProduct(emptyAlbumCdCatalog(), writeInput());
  assert.equal(listPublishedAlbumCdProducts(created.catalog).length, 0);
  assert.equal(findPublishedAlbumCdProduct(created.catalog, "night-album"), undefined);
});

test("updating a product keeps a unique slug", () => {
  const first = createAlbumCdProduct(emptyAlbumCdCatalog(), writeInput());
  const second = createAlbumCdProduct(first.catalog, writeInput({ title: "آلبوم روز", slug: "day-album" }));
  const updated = updateAlbumCdProduct(second.catalog, second.product.id, writeInput({ slug: "night-album" }));
  assert.equal(updated.product.slug, "night-album-2");
});

test("import creates a draft and later refreshes images without publishing", () => {
  const first = upsertImportedAlbumCdProduct(emptyAlbumCdCatalog(), "night-album", {
    sampleImagePath: "/original-album-cd/night-album.webp",
    sampleThumbPath: "/original-album-cd/night-album.thumb.webp",
    originalImagePath: "",
    originalThumbPath: "",
  });
  assert.equal(first.created, true);
  assert.equal(first.product.status, "draft");

  const published = updateAlbumCdStatus(first.catalog, first.product.id, "published");
  const renamed = updateAlbumCdProduct(
    published.catalog,
    first.product.id,
    writeInput({ title: "عنوان ادمین", status: "published" }),
  );
  const second = upsertImportedAlbumCdProduct(renamed.catalog, "night-album", {
    sampleImagePath: "/original-album-cd/night-album.v2.webp",
    sampleThumbPath: "/original-album-cd/night-album.v2.thumb.webp",
    originalImagePath: "/original-album-cd/night-album.original.webp",
    originalThumbPath: "/original-album-cd/night-album.original.thumb.webp",
  });
  assert.equal(second.created, false);
  assert.equal(second.product.title, "عنوان ادمین");
  assert.equal(second.product.status, "published");
  assert.equal(second.product.sampleImagePath, "/original-album-cd/night-album.v2.webp");
});

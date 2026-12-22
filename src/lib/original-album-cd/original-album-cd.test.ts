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
  upsertGeneratedAlbumCdProduct,
  upsertImportedAlbumCdProduct,
} from "./logic";
import { albumCdSlotId, albumCdTemplateId } from "./mockup-types";
import { albumCdGalleryImages, albumCdWriteSchema, parseAlbumCdCatalog } from "./schema";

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

test("legacy products without mockup fields still parse", () => {
  const created = createAlbumCdProduct(emptyAlbumCdCatalog(), writeInput());
  const legacy = {
    version: 1,
    products: created.catalog.products.map(({ designId: _designId, mockups: _mockups, ...product }) => product),
  };
  const catalog = parseAlbumCdCatalog(legacy);
  assert.equal(catalog.products[0]?.designId, "");
  assert.deepEqual(catalog.products[0]?.mockups, []);
});

test("jewel-case slot names map to cover, disc, and spine", () => {
  assert.equal(albumCdSlotId("Cover"), "cover");
  assert.equal(albumCdSlotId("Back cover"), "cover");
  assert.equal(albumCdSlotId("CD"), "cd");
  assert.equal(albumCdSlotId("Side"), "side");
  assert.equal(albumCdTemplateId("Cd_Jewel_Case_1"), "cd-jewel-case-1");
});

test("gallery lists the hero and remaining mockups once", () => {
  const generated = upsertGeneratedAlbumCdProduct(emptyAlbumCdCatalog(), {
    designId: "dsn_1",
    title: "آبان",
    slug: "aban",
    shortDescription: "طرح آبان",
    description: "چاپ روی سی‌دی",
    alt: "آبان",
    mockups: [
      {
        templateId: "cd-jewel-case-1",
        imagePath: "/original-album-cd/mockups/aban/cd-jewel-case-1.webp",
        thumbPath: "/original-album-cd/mockups/aban/cd-jewel-case-1.thumb.webp",
      },
      {
        templateId: "cd-jewel-case-2",
        imagePath: "/original-album-cd/mockups/aban/cd-jewel-case-2.webp",
        thumbPath: "/original-album-cd/mockups/aban/cd-jewel-case-2.thumb.webp",
      },
    ],
    publish: true,
  });
  assert.deepEqual(
    albumCdGalleryImages(generated.product).map((frame) => frame.src),
    [
      "/original-album-cd/mockups/aban/cd-jewel-case-1.webp",
      "/original-album-cd/mockups/aban/cd-jewel-case-2.webp",
    ],
  );
});

test("generated mockups publish a product linked to the phone design", () => {
  const generated = upsertGeneratedAlbumCdProduct(emptyAlbumCdCatalog(), {
    designId: "dsn_1",
    title: "آبان",
    slug: "aban",
    shortDescription: "طرح آبان",
    description: "چاپ روی سی‌دی",
    alt: "آبان",
    mockups: [
      {
        templateId: "cd-jewel-case-1",
        imagePath: "/original-album-cd/mockups/aban/cd-jewel-case-1.webp",
        thumbPath: "/original-album-cd/mockups/aban/cd-jewel-case-1.thumb.webp",
      },
    ],
    publish: true,
  });
  assert.equal(generated.product.designId, "dsn_1");
  assert.equal(generated.product.status, "published");
  assert.equal(generated.product.sampleImagePath, "/original-album-cd/mockups/aban/cd-jewel-case-1.webp");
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

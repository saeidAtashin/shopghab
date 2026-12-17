import assert from "node:assert/strict";
import test from "node:test";

import {
  createAttribute,
  createCategory,
  createCollection,
  createDesign,
  emptyCatalog,
  parsePublicListingQuery,
  queryPublicDesigns,
  updateCategory,
} from "../catalog/logic";
import type {
  CategoryWriteInput,
  DesignCatalog,
  DesignWriteInput,
} from "../catalog/schema";
import type { MockupRecord } from "@/lib/mockups/types";
import {
  DEFAULT_LANDING_SECTIONS,
  parseLandingSections,
  selectLandingItems,
} from "./sections";
import {
  landingBannerChoices,
  landingTaxonomy,
  sanitizeLandingBanners,
} from "./taxonomy";

const NOW = "2026-01-01T00:00:00.000Z";

function readyMockup(imagePath: string, thumbnailPath: string): MockupRecord {
  return {
    templateId: "case",
    path: imagePath,
    thumbPath: thumbnailPath || imagePath,
    width: 1600,
    height: 1067,
    contentHash: "test",
    templateVersion: "1",
    generatedAt: NOW,
    status: "ready",
    error: "",
  };
}

function attachProductMockups(catalog: DesignCatalog): DesignCatalog {
  for (const design of catalog.designs) {
    if (!design.imagePath.startsWith("/designed/")) continue;
    design.mockups = [readyMockup(design.imagePath, design.thumbnailPath)];
  }
  return catalog;
}

function categoryInput(name: string, slug: string): CategoryWriteInput {
  return {
    name,
    slug,
    parentId: null,
    description: `توضیح ${name}`,
    seoTitle: "",
    seoDescription: "",
    coverImage: "",
    status: "active",
  };
}

test("landing section defaults survive invalid files", () => {
  const first = parseLandingSections(undefined);
  first.categories.visible = false;
  assert.equal(
    parseLandingSections({ categories: { visible: true, style: "nope" } })
      .categories.style,
    "bento",
  );
  assert.deepEqual(
    parseLandingSections(DEFAULT_LANDING_SECTIONS),
    DEFAULT_LANDING_SECTIONS,
  );
  assert.equal(parseLandingSections(undefined).categories.visible, true);
  assert.equal(parseLandingSections(undefined).features.itemIds, undefined);
  assert.deepEqual(
    parseLandingSections({
      ...DEFAULT_LANDING_SECTIONS,
      features: {
        visible: true,
        style: "glass",
        itemIds: ["val_red", "missing"],
      },
    }).features.itemIds,
    ["val_red", "missing"],
  );
  assert.deepEqual(
    parseLandingSections({
      ...DEFAULT_LANDING_SECTIONS,
      categories: {
        visible: true,
        style: "bento",
        banners: {
          cat_nature: "dsn_anar",
          ["x".repeat(81)]: "dsn_bad",
          cat_bad: 4,
        },
      },
    }).categories.banners,
    { cat_nature: "dsn_anar" },
  );
  const dropped = parseLandingSections({
    ...DEFAULT_LANDING_SECTIONS,
    features: { visible: false, style: "glass", banners: "nope" },
  });
  assert.equal(dropped.features.visible, false);
  assert.equal(dropped.features.style, "glass");
  assert.equal(dropped.features.banners, undefined);
});

test("legacy landing files gain a finite ordered feed", () => {
  const legacy = parseLandingSections({
    categories: { visible: true, style: "bento" },
    features: { visible: false, style: "glass" },
    collections: { visible: false, style: "ticket" },
  });
  assert.deepEqual(legacy.order, [
    "designs",
    "filmstrip",
    "categories",
    "recent",
    "collections",
    "features",
  ]);
  assert.deepEqual(legacy.designs, { visible: true, limit: 20 });
  assert.equal(legacy.filmstrip.visible, true);
  assert.equal(legacy.recent.visible, true);
  assert.equal(legacy.features.visible, false);

  const reordered = parseLandingSections({
    ...DEFAULT_LANDING_SECTIONS,
    order: ["recent", "designs", "designs", "nope"],
    designs: { visible: false, limit: 99 },
    filmstrip: { visible: false },
  });
  assert.equal(reordered.designs.visible, false);
  assert.equal(reordered.designs.limit, 48);
  assert.equal(reordered.filmstrip.visible, false);
  assert.equal(reordered.order[0], "recent");
  assert.equal(reordered.order[1], "designs");
  assert.equal(reordered.order.length, 6);
  assert.equal(new Set(reordered.order).size, 6);
});

test("landing item selection keeps order and drops unknown ids", () => {
  const items = [
    { id: "red", title: "قرمز" },
    { id: "blue", title: "آبی" },
    { id: "green", title: "سبز" },
  ];
  assert.deepEqual(
    selectLandingItems(items, undefined).map((item) => item.id),
    ["red", "blue", "green"],
  );
  assert.deepEqual(
    selectLandingItems(items, ["green", "missing", "red", "green"]).map(
      (item) => item.id,
    ),
    ["green", "red"],
  );
  assert.deepEqual(selectLandingItems(items, []), []);
});

test("attribute query filters published designs and stays out of the index", () => {
  const category = createCategory(
    emptyCatalog(),
    categoryInput("طبیعت", "nature"),
    NOW,
  );
  const grouped = createAttribute(
    category.catalog,
    { kind: "group", name: "رنگ", slug: "colors" },
    NOW,
  );
  const group = grouped.attributeGroups[0];
  assert.ok(group);
  const valued = createAttribute(
    grouped,
    { kind: "value", groupId: group.id, name: "قرمز" },
    NOW,
  );
  const value = valued.attributeValues[0];
  assert.ok(value);
  const collected = createCollection(
    valued,
    {
      name: "یلدا",
      slug: "yalda",
      description: "شب یلدا",
      seoTitle: "",
      seoDescription: "",
      coverImage: "",
      status: "active",
    },
    NOW,
  );
  const input: DesignWriteInput = {
    title: "انار",
    titleEn: "",
    slug: "anar",
    shortDescription: "طرح انار",
    description: "",
    categoryIds: [category.category.id],
    attributeValueIds: [value.id],
    collectionIds: [collected.collection.id],
    tags: [],
    colors: [],
    styles: [],
    alt: "انار",
    imagePath: "/designed/anar.webp",
    thumbnailPath: "/designed/thumbs/anar.webp",
    gallery: [],
    seoTitle: "",
    seoDescription: "",
    ogImage: "",
    status: "published",
    featured: false,
    sortOrder: 0,
    templateSlug: "anar",
  };
  const saved = createDesign(collected.catalog, input, NOW);
  saved.design.mockups = [
    readyMockup(saved.design.imagePath, saved.design.thumbnailPath),
  ];
  const unused = createCategory(
    saved.catalog,
    categoryInput("خالی", "empty-theme"),
    NOW,
  );
  const emptyCollection = createCollection(
    unused.catalog,
    {
      name: "بدون طرح",
      slug: "empty-set",
      description: "",
      seoTitle: "",
      seoDescription: "",
      coverImage: "",
      status: "active",
    },
    NOW,
  );

  const cards = landingTaxonomy(emptyCollection.catalog);
  assert.equal(cards.categories.length, 1);
  assert.equal(cards.categories[0]?.title, "طبیعت");
  assert.equal(cards.categories[0]?.href, "/designs/category/nature");
  assert.equal(cards.categories[0]?.image, "/designed/thumbs/anar.webp");
  assert.equal(cards.collections.length, 2);
  assert.equal(cards.collections[0]?.href, "/designs/collection/yalda");
  assert.equal(cards.features.length, 1);
  assert.equal(cards.features[0]?.title, "قرمز");
  assert.equal(cards.features[0]?.description, "رنگ");
  assert.equal(cards.features[0]?.group, "رنگ");
  assert.equal(cards.features[0]?.href, `/designs/filter/colors/${value.slug}`);
  assert.equal(cards.featureGroups.length, 1);
  assert.equal(
    cards.featureGroups[0]?.chips[0]?.href,
    `/designs/filter/colors/${value.slug}`,
  );

  const publicCards = landingTaxonomy(
    emptyCollection.catalog,
    {},
    { publicOnly: true },
  );
  assert.equal(publicCards.categories.length, 1);
  assert.equal(publicCards.collections.length, 1);
  assert.equal(publicCards.collections[0]?.href, "/designs/collection/yalda");
  assert.equal(publicCards.features.length, 1);

  const withEmptyValue = createAttribute(
    emptyCollection.catalog,
    { kind: "value", groupId: group.id, name: "آبی" },
    NOW,
  );
  const adminFeatures = landingTaxonomy(withEmptyValue);
  assert.equal(adminFeatures.features.length, 2);
  assert.equal(adminFeatures.featureGroups[0]?.chips.length, 2);
  assert.equal(adminFeatures.collections.length, 2);
  const publicFeatures = landingTaxonomy(
    withEmptyValue,
    {},
    { publicOnly: true },
  );
  assert.equal(publicFeatures.features.length, 1);
  assert.equal(publicFeatures.featureGroups[0]?.chips.length, 1);
  assert.equal(publicFeatures.collections.length, 1);

  assert.equal(
    queryPublicDesigns(emptyCollection.catalog, { attributeValueId: value.id })
      .total,
    1,
  );
  assert.equal(
    queryPublicDesigns(emptyCollection.catalog, {
      attributeValueId: "val_missing",
    }).total,
    0,
  );
  const flat = createDesign(
    emptyCollection.catalog,
    {
      ...input,
      title: "ساده",
      slug: "flat-art",
      templateSlug: "flat-art",
      imagePath: "/designed/flat-art.webp",
      thumbnailPath: "/designed/thumbs/flat-art.webp",
    },
    NOW,
  );
  assert.equal(flat.design.mockups.length, 0);
  assert.equal(
    queryPublicDesigns(flat.catalog, { attributeValueId: value.id }).total,
    1,
  );
  assert.equal(parsePublicListingQuery({ attr: value.id }).noIndex, true);
  assert.equal(parsePublicListingQuery({ attr: value.id }).attr, value.id);
  assert.equal(parsePublicListingQuery({}).attr, "");
  assert.equal(parsePublicListingQuery({}).noIndex, false);
  assert.equal(parsePublicListingQuery({ attr: "../secret" }).attr, "");
});

function designInput(
  title: string,
  slug: string,
  categoryIds: string[],
  extra: Partial<DesignWriteInput> = {},
): DesignWriteInput {
  return {
    title,
    titleEn: "",
    slug,
    shortDescription: title,
    description: "",
    categoryIds,
    attributeValueIds: [],
    collectionIds: [],
    tags: [],
    colors: [],
    styles: [],
    alt: title,
    imagePath: `/designed/${slug}.webp`,
    thumbnailPath: `/designed/thumbs/${slug}.webp`,
    gallery: [],
    seoTitle: "",
    seoDescription: "",
    ogImage: "",
    status: "published",
    featured: false,
    sortOrder: 0,
    templateSlug: slug,
    ...extra,
  };
}

test("pinned design replaces the automatic landing card photo", () => {
  const nature = createCategory(
    emptyCatalog(),
    categoryInput("طبیعت", "nature"),
    NOW,
  );
  const leaf = createCategory(
    nature.catalog,
    { ...categoryInput("برگ", "leaf"), parentId: nature.category.id },
    NOW,
  );
  const other = createCategory(leaf.catalog, categoryInput("شهر", "city"), NOW);
  const grouped = createAttribute(
    other.catalog,
    { kind: "group", name: "رنگ", slug: "colors" },
    NOW,
  );
  const group = grouped.attributeGroups[0];
  assert.ok(group);
  const valued = createAttribute(
    grouped,
    { kind: "value", groupId: group.id, name: "قرمز" },
    NOW,
  );
  const value = valued.attributeValues[0];
  assert.ok(value);
  const collected = createCollection(
    valued,
    {
      name: "یلدا",
      slug: "yalda",
      description: "",
      seoTitle: "",
      seoDescription: "",
      coverImage: "",
      status: "active",
    },
    NOW,
  );
  const first = createDesign(
    collected.catalog,
    designInput("انار", "anar", [nature.category.id], {
      attributeValueIds: [value.id],
      collectionIds: [collected.collection.id],
    }),
    NOW,
  );
  const later = createDesign(
    first.catalog,
    designInput("انار دوم", "anar-2", [nature.category.id], {
      attributeValueIds: [value.id],
      collectionIds: [collected.collection.id],
    }),
    NOW,
  );
  const child = createDesign(
    later.catalog,
    designInput("برگ", "leaf-art", [leaf.category.id]),
    NOW,
  );
  const outsider = createDesign(
    child.catalog,
    designInput("برج", "tower", [other.category.id]),
    NOW,
  );
  const covered = updateCategory(
    outsider.catalog,
    nature.category.id,
    { ...categoryInput("طبیعت", "nature"), coverImage: "/designed/cover.webp" },
    NOW,
  );
  attachProductMockups(covered.catalog);

  const automatic = landingTaxonomy(covered.catalog);
  const natureCard = automatic.categories.find(
    (card) => card.id === nature.category.id,
  );
  assert.equal(natureCard?.image, "/designed/cover.webp");

  const ignored = landingTaxonomy(covered.catalog, {
    categories: { [nature.category.id]: outsider.design.id },
  });
  assert.equal(
    ignored.categories.find((card) => card.id === nature.category.id)?.image,
    "/designed/cover.webp",
  );

  const pinned = landingTaxonomy(covered.catalog, {
    categories: { [nature.category.id]: child.design.id },
    features: { [value.id]: later.design.id },
    collections: { [collected.collection.id]: later.design.id },
  });
  assert.equal(
    pinned.categories.find((card) => card.id === nature.category.id)?.image,
    "/designed/thumbs/leaf-art.webp",
  );
  assert.equal(pinned.features[0]?.image, "/designed/thumbs/anar-2.webp");
  assert.equal(
    pinned.collections.find((card) => card.id === collected.collection.id)
      ?.image,
    "/designed/thumbs/anar-2.webp",
  );
  assert.equal(
    landingTaxonomy(covered.catalog).features[0]?.image,
    "/designed/thumbs/anar.webp",
  );

  const choices = landingBannerChoices(covered.catalog);
  assert.ok(
    choices
      .find((choice) => choice.id === child.design.id)
      ?.cardIds.includes(nature.category.id),
  );
  assert.equal(
    choices
      .find((choice) => choice.id === outsider.design.id)
      ?.cardIds.includes(nature.category.id),
    false,
  );

  const cleaned = sanitizeLandingBanners(covered.catalog, {
    ...DEFAULT_LANDING_SECTIONS,
    categories: {
      visible: true,
      style: "bento",
      itemIds: [],
      banners: {
        [nature.category.id]: child.design.id,
        [other.category.id]: child.design.id,
        missing: first.design.id,
      },
      bannerSources: {
        [nature.category.id]: "mockup",
        [other.category.id]: "original",
        orphan: "mockup",
      },
    },
  });
  assert.deepEqual(cleaned.categories.banners, {
    [nature.category.id]: child.design.id,
  });
  assert.deepEqual(cleaned.categories.bannerSources, {
    [nature.category.id]: "mockup",
  });
  assert.deepEqual(cleaned.categories.itemIds, []);
});

test("category cards use flat artwork when the phone mockup thumb differs", () => {
  const nature = createCategory(
    emptyCatalog(),
    categoryInput("طبیعت", "nature"),
    NOW,
  );
  const created = createDesign(
    nature.catalog,
    designInput("انار", "anar", [nature.category.id]),
    NOW,
  );
  const catalog = attachProductMockups(created.catalog);
  const design = catalog.designs.find((item) => item.id === created.design.id);
  assert.ok(design?.mockups[0]);
  design.mockups[0].path = "/designed/mockups/anar/iphone-pro-in-hand.webp";
  design.mockups[0].thumbPath =
    "/designed/mockups/anar/iphone-pro-in-hand.thumb.webp";

  assert.equal(
    landingTaxonomy(catalog).categories[0]?.image,
    "/designed/thumbs/anar.webp",
  );

  const pinned = landingTaxonomy(catalog, {
    categories: { [nature.category.id]: created.design.id },
  });
  assert.equal(pinned.categories[0]?.image, "/designed/thumbs/anar.webp");

  design.thumbnailPath = "";
  assert.equal(
    landingTaxonomy(catalog).categories[0]?.image,
    "/designed/anar.webp",
  );
});

test("bannerSources can force mockup or original per pinned card", () => {
  const nature = createCategory(
    emptyCatalog(),
    categoryInput("طبیعت", "nature"),
    NOW,
  );
  const grouped = createAttribute(
    nature.catalog,
    { kind: "group", name: "رنگ", slug: "colors" },
    NOW,
  );
  const group = grouped.attributeGroups[0];
  assert.ok(group);
  const valued = createAttribute(
    grouped,
    { kind: "value", groupId: group.id, name: "قرمز" },
    NOW,
  );
  const value = valued.attributeValues[0];
  assert.ok(value);
  const collected = createCollection(
    valued,
    {
      name: "یلدا",
      slug: "yalda",
      description: "",
      seoTitle: "",
      seoDescription: "",
      coverImage: "",
      status: "active",
    },
    NOW,
  );
  const created = createDesign(
    collected.catalog,
    designInput("انار", "anar", [nature.category.id], {
      attributeValueIds: [value.id],
      collectionIds: [collected.collection.id],
    }),
    NOW,
  );
  const catalog = attachProductMockups(created.catalog);
  const design = catalog.designs.find((item) => item.id === created.design.id);
  assert.ok(design?.mockups[0]);
  design.mockups[0].path = "/designed/mockups/anar/iphone-pro-in-hand.webp";
  design.mockups[0].thumbPath =
    "/designed/mockups/anar/iphone-pro-in-hand.thumb.webp";

  const asMockup = landingTaxonomy(catalog, {
    categories: {
      banners: { [nature.category.id]: created.design.id },
      bannerSources: { [nature.category.id]: "mockup" },
    },
  });
  assert.equal(
    asMockup.categories[0]?.image,
    "/designed/mockups/anar/iphone-pro-in-hand.thumb.webp",
  );

  const asOriginal = landingTaxonomy(catalog, {
    features: {
      banners: { [value.id]: created.design.id },
      bannerSources: { [value.id]: "original" },
    },
    collections: {
      banners: { [collected.collection.id]: created.design.id },
      bannerSources: { [collected.collection.id]: "original" },
    },
  });
  assert.equal(asOriginal.features[0]?.image, "/designed/thumbs/anar.webp");
  assert.equal(
    asOriginal.collections.find((card) => card.id === collected.collection.id)
      ?.image,
    "/designed/thumbs/anar.webp",
  );

  const legacy = landingTaxonomy(catalog, {
    categories: { [nature.category.id]: created.design.id },
    features: { [value.id]: created.design.id },
  });
  assert.equal(legacy.categories[0]?.image, "/designed/thumbs/anar.webp");
  assert.equal(
    legacy.features[0]?.image,
    "/designed/mockups/anar/iphone-pro-in-hand.thumb.webp",
  );

  assert.deepEqual(
    parseLandingSections({
      ...DEFAULT_LANDING_SECTIONS,
      categories: {
        visible: true,
        style: "bento",
        banners: { cat_nature: "dsn_anar" },
        bannerSources: {
          cat_nature: "mockup",
          bad: "nope",
          ["x".repeat(81)]: "original",
        },
      },
    }).categories.bannerSources,
    { cat_nature: "mockup" },
  );
});

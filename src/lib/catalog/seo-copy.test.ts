import assert from "node:assert/strict";
import test from "node:test";

import { caseQuote } from "../cases/brands.static";
import { designProductJsonLd } from "../seo/jsonld";
import { createPageMetadata } from "../seo/metadata";
import { featuredModelDesigns, modelPageJsonLd, resolveModelSeo } from "../seo/case-model-seo";
import {
  categoryPageHeading,
  designPageBody,
  designPageFaq,
  suggestedCategoryIntro,
  suggestedCategorySeoDescription,
  suggestedCategorySeoTitle,
  suggestedCollectionSeoDescription,
  suggestedCollectionSeoTitle,
  suggestedDesignAlt,
  suggestedDesignSeoDescription,
  suggestedDesignSeoTitle,
  suggestedFilterSeoDescription,
  suggestedFilterSeoTitle,
} from "./seo-copy";

test("design SEO title stays within the snippet length and names the product", () => {
  const title = suggestedDesignSeoTitle("طرح قاب انتزاعی 1164");
  assert.ok(title.includes("قاب"));
  assert.ok(title.length <= 60);
  assert.equal(title, "طرح قاب انتزاعی 1164 برای قاب موبایل");
});

test("long design titles keep the قاب موبایل ending", () => {
  const title = suggestedDesignSeoTitle(
    "طرح قاب انتزاعی Abstract Background Of Overlapping Geometric Triangle Pattern",
  );
  assert.ok(title.endsWith("برای قاب موبایل"));
  assert.ok(title.length <= 60);
});

test("generated descriptions stay in snippet range and avoid awkward repeats", () => {
  const samples = [
    suggestedDesignSeoDescription({
      title: "طرح قاب انتزاعی 1164",
      slug: "1164",
      categoryName: "انتزاعی",
      tags: ["انتزاعی", "سایر"],
    }),
    suggestedCollectionSeoDescription("یلدا", "yalda"),
  ];
  for (const description of samples) {
    assert.ok(description.length >= 140 && description.length <= 160, description);
    assert.equal(description.split("شاپ قاب").length - 1, 1, description);
    assert.equal(description.includes("طرح طرح"), false, description);
    assert.equal(/\s\S{1,2}$/.test(description), false, description);
  }
});

test("category and filter copy targets خرید قاب searches", () => {
  assert.equal(suggestedCategorySeoTitle("انتزاعی"), "خرید قاب موبایل طرح انتزاعی");
  assert.equal(suggestedCategorySeoTitle("طرح مینیمال"), "خرید قاب موبایل طرح مینیمال");
  assert.equal(suggestedCollectionSeoTitle("طرح‌های خاص و کمیاب", "rare"), "خرید قاب خاص");
  assert.equal(
    suggestedCollectionSeoTitle("طرح‌های اختصاصی ShopGhab", "shopghab-exclusive"),
    "طرح اختصاصی قاب موبایل",
  );
  assert.equal(suggestedCollectionSeoTitle("پرفروش‌ترین‌ها", "bestsellers"), "پرفروش‌ترین قاب موبایل");
  assert.equal(suggestedFilterSeoTitle("colors", "مشکی"), "خرید قاب موبایل مشکی");
  assert.equal(suggestedFilterSeoTitle("visual-styles", "مینیمال"), "خرید قاب گوشی طرح مینیمال");
  assert.equal(suggestedFilterSeoTitle("mood", "شاد"), "قاب موبایل شاد");

  const descriptions = [
    suggestedCategorySeoDescription("مینیمال", "minimal", "انتزاعی و مینیمال"),
    suggestedFilterSeoDescription("colors", "مشکی", "black"),
    suggestedFilterSeoDescription("visual-styles", "مینیمال", "minimal"),
    suggestedFilterSeoDescription("mood", "شاد", "happy"),
  ];
  for (const description of descriptions) {
    assert.ok(description.length >= 140 && description.length <= 160, description);
    assert.ok(description.includes("خرید قاب موبایل") || description.includes("قاب موبایل"), description);
    assert.equal(description.split("شاپ قاب").length - 1, 1, description);
    assert.equal(description.includes("طرح طرح"), false, description);
  }
});

test("design pages get a short body and three faqs without ratings", () => {
  const body = designPageBody({
    title: "طرح قاب گربه",
    slug: "gorb-e",
    categoryName: "حیوانات",
  });
  assert.ok(body.includes("حیوانات"));
  assert.ok(body.includes("طراحی اختصاصی"));
  assert.ok(body.split(". ").length >= 3, body);
  assert.equal(designPageFaq({ title: "طرح قاب گربه", categoryName: "حیوانات" }).length, 3);

  const product = designProductJsonLd({
    name: "طرح قاب گربه برای قاب موبایل",
    description: "توضیح",
    path: "/designs/gorb-e",
    sku: "dsn_test",
    priceToman: 1_300_000,
  });
  const offers = product.offers as { price: number; priceCurrency: string };
  assert.equal(offers.price, 13_000_000);
  assert.equal(offers.priceCurrency, "IRR");
  assert.equal("aggregateRating" in product, false);

  const robots = createPageMetadata({ title: "مخفی", noIndex: true }).robots as {
    index: boolean;
    follow: boolean;
  };
  assert.equal(robots.index, false);
  assert.equal(robots.follow, true);
});

test("samsung sale price is 100000 toman below the shared sale price", () => {
  assert.equal(caseQuote().listPrice, 1_550_000);
  assert.equal(caseQuote().salePrice, 1_300_000);
  assert.equal(caseQuote("apple").salePrice, 1_300_000);
  assert.equal(caseQuote("samsung").salePrice, 1_200_000);
  assert.equal(caseQuote("samsung").listPrice, 1_550_000);
});

test("model hubs list at most twelve designs and do not repeat the brand crumb", () => {
  const many = Array.from({ length: 40 }, (_, index) => ({
    title: `طرح ${index}`,
    slug: `tarh-${index}`,
  }));
  const featured = featuredModelDesigns(many, "iphone-15");
  assert.equal(featured.length, 12);

  const ctx = resolveModelSeo("apple", "iphone-15");
  assert.ok(ctx);
  const schemas = modelPageJsonLd(ctx, many);
  const list = schemas.find((schema) => schema["@type"] === "ItemList");
  assert.equal(list?.numberOfItems, 12);
  const crumbs = schemas.find((schema) => schema["@type"] === "BreadcrumbList");
  const items = crumbs?.itemListElement as { item?: string }[];
  const urls = items.map((item) => item.item).filter(Boolean);
  assert.equal(new Set(urls).size, urls.length);
});

test("alt text names the design and the shop without طرح قاب duplication", () => {
  assert.equal(suggestedDesignAlt("طرح قاب اسلامی"), "طرح قاب موبایل اسلامی — شاپ قاب");
  assert.equal(suggestedDesignAlt("برگ نخل"), "طرح قاب موبایل برگ نخل — شاپ قاب");
});

test("category page heading stays human while intro mentions dual offer", () => {
  assert.equal(categoryPageHeading("هنر ایرانی"), "هنر ایرانی");
  const intro = suggestedCategoryIntro("انیمه", "فانتزی");
  assert.ok(intro.includes("انیمه"));
  assert.ok(intro.includes("اختصاصی") || intro.includes("آماده"));
});

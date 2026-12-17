import { notFound } from "next/navigation";
import { Suspense } from "react";
import JsonLd from "@/app/components/seo/JsonLd";
import { createPageMetadata } from "@/lib/seo/metadata";
import {
  featuredModelDesigns,
  modelPageJsonLd,
  modelPurchaseFaq,
  resolveModelSeo,
} from "@/lib/seo/case-model-seo";
import {
  CASE_TYPES,
  getBrandBySlug,
  getModelBySlug,
  PHONE_MODELS,
} from "@/lib/cases/brands.static";
import { readCatalog } from "@/lib/catalog/store";
import { isPublicCatalogDesign } from "@/lib/catalog/logic";
import ModelCaseHubClient from "./ModelCaseHubClient";

type Props = { params: Promise<{ brand: string; model: string }> };

export async function generateStaticParams() {
  return PHONE_MODELS.filter((m) => m.brandSlug !== "other").map((m) => ({
    brand: m.brandSlug,
    model: m.slug,
  }));
}

export async function generateMetadata({ params }: Props) {
  const { brand, model } = await params;
  const ctx = resolveModelSeo(brand, model);
  if (!ctx) return {};

  return createPageMetadata({
    title: ctx.title,
    description: ctx.description,
    path: ctx.canonicalPath,
    keywords: ctx.keywords,
    ogImage: ctx.ogImage,
  });
}

export default async function ModelCaseHubPage({ params }: Props) {
  const { brand: brandSlug, model: modelSlug } = await params;
  const brand = getBrandBySlug(brandSlug);
  const model = getModelBySlug(brandSlug, modelSlug);
  if (!brand || !model) notFound();

  const seo = resolveModelSeo(brandSlug, modelSlug)!;
  const faq = modelPurchaseFaq(brand.name, model.name);
  const templates = featuredModelDesigns(
    readCatalog()
      .designs.filter((design) => isPublicCatalogDesign(design))
      .map((design) => ({ title: design.title, slug: design.slug })),
    model.slug,
  );

  return (
    <>
      <JsonLd data={modelPageJsonLd(seo, templates)} />
      <Suspense fallback={null}>
        <ModelCaseHubClient
          brand={brand}
          model={model}
          caseTypes={CASE_TYPES}
          faq={faq}
          featuredDesigns={templates}
        />
      </Suspense>
    </>
  );
}

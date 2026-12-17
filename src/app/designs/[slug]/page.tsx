import { notFound, permanentRedirect } from "next/navigation";

import CatalogBreadcrumbs from "@/app/components/designs/CatalogBreadcrumbs";
import DesignDetailClient from "@/app/components/designs/DesignDetailClient";
import JsonLd from "@/app/components/seo/JsonLd";
import { getCaseTemplateBySlug } from "@/lib/cases/templates.static";
import { DEFAULT_REFERENCE_CANVAS, type CaseTemplate } from "@/lib/design/types";
import {
  categoryChain,
  designHasImage,
  designOgImage,
  designSeoDescription,
  designSeoTitle,
  findPublishedDesign,
  findRedirectTarget,
  isCategoryIndexable,
  isCollectionIndexable,
  primaryCategory,
  relatedDesigns,
} from "@/lib/catalog/logic";
import { DESIGN_EXPLORE_LINKS, designPageBody, designPageFaq } from "@/lib/catalog/seo-copy";
import { CASE_TYPES, getCaseTotalPrice, SELECTABLE_CASE_TYPE_SLUG } from "@/lib/cases/brands.static";
import { selectProductImages } from "@/lib/mockups/display";
import { readCatalog } from "@/lib/catalog/store";
import { breadcrumbJsonLd, breadcrumbTrail } from "@/lib/seo/breadcrumbs";
import { designProductJsonLd, faqPageJsonLd, webPageJsonLd } from "@/lib/seo/jsonld";
import { createPageMetadata } from "@/lib/seo/metadata";

export const dynamic = "force-dynamic";

type Props = {
  params: Promise<{ slug: string }>;
};

export async function generateMetadata({ params }: Props) {
  const { slug } = await params;
  const catalog = readCatalog();
  const design = findPublishedDesign(catalog, slug) ?? findRedirectTarget(catalog, slug);
  if (!design) return {};

  const categoryName = primaryCategory(catalog, design)?.name;
  return createPageMetadata({
    title: designSeoTitle(design),
    description: designSeoDescription(design, categoryName),
    path: `/designs/${design.slug}`,
    ogImage: designOgImage(design),
    noIndex: !designHasImage(design),
  });
}

export default async function DesignDetailPage({ params }: Props) {
  const { slug } = await params;
  const catalog = readCatalog();
  const direct = findPublishedDesign(catalog, slug);
  if (!direct) {
    const target = findRedirectTarget(catalog, slug);
    if (target) permanentRedirect(`/designs/${target.slug}`);
    notFound();
  }

  const category = primaryCategory(catalog, direct);
  const chain = category
    ? categoryChain(catalog, category).filter((item) => isCategoryIndexable(catalog, item))
    : [];
  const title = designSeoTitle(direct);
  const description = designSeoDescription(direct, category?.name);
  const body = designPageBody({
    title: direct.title,
    slug: direct.slug,
    categoryName: category?.name,
  });
  const faq = designPageFaq({ title: direct.title, categoryName: category?.name });
  const matte = CASE_TYPES.find((item) => item.slug === SELECTABLE_CASE_TYPE_SLUG);
  const priceToman = matte ? getCaseTotalPrice(matte, false) : undefined;
  const path = `/designs/${direct.slug}`;
  const exploreLinks = [
    ...chain.map((item) => ({
      href: `/designs/category/${item.slug}`,
      label: item.name,
    })),
    ...DESIGN_EXPLORE_LINKS,
  ];
  const categories = direct.categoryIds
    .map((id) => catalog.categories.find((item) => item.id === id))
    .filter((item): item is NonNullable<typeof item> => Boolean(item))
    .filter((item) => isCategoryIndexable(catalog, item))
    .map((item) => ({ slug: item.slug, name: item.name }));
  const collections = direct.collectionIds
    .map((id) => catalog.collections.find((item) => item.id === id))
    .filter((item): item is NonNullable<typeof item> => Boolean(item))
    .filter((item) => isCollectionIndexable(catalog, item))
    .map((item) => ({ slug: item.slug, name: item.name }));
  const crumbs = breadcrumbTrail(
    { label: "طراحی‌های آماده", href: "/designs" },
    ...chain.map((item) => ({
      label: item.name,
      href: `/designs/category/${item.slug}`,
    })),
    { label: direct.title },
  );
  const staticTemplate = getCaseTemplateBySlug(direct.templateSlug) ?? null;
  const template: CaseTemplate = staticTemplate ?? {
    id: direct.id,
    slug: direct.slug,
    title: direct.title,
    description: direct.description || direct.shortDescription || description,
    thumbnail: direct.thumbnailPath || direct.imagePath,
    tags: direct.tags,
    referenceCanvas: DEFAULT_REFERENCE_CANVAS,
    layers: [],
  };
  const images = selectProductImages(direct);
  const gallery = images.frames.map((frame) => ({
    src: frame.src,
    thumb: frame.thumb || frame.src,
    artwork: frame.src === direct.imagePath,
  }));
  if (direct.imagePath && !gallery.some((frame) => frame.src === direct.imagePath)) {
    gallery.push({
      src: direct.imagePath,
      thumb: direct.thumbnailPath || direct.imagePath,
      artwork: true,
    });
  }
  const related = relatedDesigns(catalog, direct).map((item) => ({
    slug: item.slug,
    title: item.title,
    image: item.thumbnailPath,
    alt: item.alt,
  }));

  return (
    <>
      <JsonLd
        data={[
          webPageJsonLd({ name: title, description, path }),
          designProductJsonLd({
            name: title,
            description,
            path,
            image: images.hero || undefined,
            sku: direct.id,
            category: category?.name,
            priceToman,
          }),
          faqPageJsonLd(faq),
          breadcrumbJsonLd(crumbs, path),
        ]}
      />
      <main id="main" tabIndex={-1} className="min-h-screen bg-background px-4 pb-16 pt-24 text-foreground outline-none sm:px-6">
        <div className="mx-auto max-w-[90rem]">
          <CatalogBreadcrumbs items={crumbs} />
          <div className="mt-8">
            <DesignDetailClient
              template={template}
              previewId={direct.id}
              slug={direct.slug}
              image={images.hero || direct.imagePath || ""}
              title={title}
              description={body}
              faq={faq}
              exploreLinks={exploreLinks}
              gallery={gallery}
              imageAlt={images.alt}
              categories={categories}
              collections={collections}
              tags={direct.tags}
              related={related}
              linkedTemplate={staticTemplate !== null}
            />
          </div>
        </div>
      </main>
    </>
  );
}

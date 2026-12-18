import Link from "next/link";

import HomeBenefits from "@/app/components/home/HomeBenefits";
import HomeCategoryMosaic from "@/app/components/home/HomeCategoryMosaic";
import HomeCollections from "@/app/components/home/HomeCollections";
import HomeDesignFilmstrip, { type FilmDesign } from "@/app/components/home/HomeDesignFilmstrip";
import HomeDiscovery, { type HomeFeedBlock } from "@/app/components/home/HomeDiscovery";
import HomeHero from "@/app/components/home/hero/HomeHero";
import HomeHighlights from "@/app/components/home/HomeHighlights";
import HomeRecentDesigns from "@/app/components/home/HomeRecentDesigns";
import TaxonomyCards from "@/app/components/home/taxonomy/TaxonomyCards";
import NavSearch from "@/app/components/layout/nav/NavSearch";
import { caseQuote } from "@/lib/cases/brands.static";
import {
  parsePublicListingQuery,
  publicBrowseShell,
  publicPickCards,
  queryPublicDesigns,
} from "@/lib/catalog/logic";
import type { DesignCatalog } from "@/lib/catalog/schema";
import { readCatalog } from "@/lib/catalog/store";
import { selectLandingItems, type LandingBlockId } from "@/lib/landing/sections";
import { highlightFileExists, readHighlights } from "@/lib/highlights/store";
import { highlightLinkCatalog, toPublicHighlights } from "@/lib/highlights/links";
import { readLandingSections } from "@/lib/landing/store";
import { landingTaxonomy, type TaxonomyCard } from "@/lib/landing/taxonomy";
import { formatToman } from "@/lib/shop/format";

const HERO_FILM_COUNT = 12;

function heroFilmDesigns(
  items: {
    id: string;
    slug: string;
    title: string;
    artworkPath: string;
    thumbnailPath: string;
  }[],
): FilmDesign[] {
  const source = items
    .filter((design) => design.artworkPath)
    .slice(0, HERO_FILM_COUNT)
    .map((design) => ({
      id: design.id,
      title: design.title,
      href: `/designs/${design.slug}`,
      artwork: design.artworkPath,
      thumb: design.thumbnailPath.includes("/designed/thumbs/") ? design.thumbnailPath : design.artworkPath,
    }));
  if (source.length >= 10 || source.length === 0) return source;
  const filled: FilmDesign[] = [];
  while (filled.length < 10) {
    for (const design of source) {
      filled.push({ ...design, id: `${design.id}-${filled.length}` });
      if (filled.length >= 10) break;
    }
  }
  return filled;
}

type SearchParams = {
  q?: string;
  sort?: string;
  page?: string;
  attr?: string;
  sub?: string;
};

function printablePrice(): string {
  return formatToman(caseQuote().salePrice);
}

function collectionRail(catalog: DesignCatalog) {
  for (const slug of ["bestsellers", "popular"] as const) {
    const collection = catalog.collections.find((item) => item.slug === slug);
    if (!collection) continue;
    const result = queryPublicDesigns(catalog, {
      collectionId: collection.id,
      sort: "featured",
      page: 1,
      pageSize: 8,
    });
    if (result.items.length === 0) continue;
    return {
      title: collection.name,
      href: `/designs/collection/${collection.slug}`,
      items: result.items,
    };
  }
  return null;
}

export default function HomeCasePage({ searchParams }: { searchParams: SearchParams }) {
  const query = parsePublicListingQuery(searchParams);
  const catalog = readCatalog();
  const landing = readLandingSections();
  const browsing = query.q.length > 0 || query.attrs.length > 0;
  const result = queryPublicDesigns(catalog, {
    q: query.q,
    sort: query.sort,
    page: 1,
    pageSize: landing.designs.limit,
    attributeValueIds: query.attrs,
  });

  const taxonomy = landingTaxonomy(
    catalog,
    {
      categories: {
        banners: landing.categories.banners,
        bannerSources: landing.categories.bannerSources,
      },
      features: {
        banners: landing.features.banners,
        bannerSources: landing.features.bannerSources,
      },
      collections: {
        banners: landing.collections.banners,
        bannerSources: landing.collections.bannerSources,
      },
    },
    { publicOnly: true },
  );
  const categoryItems = landing.categories.visible
    ? selectLandingItems(taxonomy.categories, landing.categories.itemIds)
    : [];
  const collectionItems = landing.collections.visible
    ? selectLandingItems(taxonomy.collections, landing.collections.itemIds)
    : [];
  const featureItems = landing.features.visible
    ? selectLandingItems(taxonomy.features, landing.features.itemIds)
    : [];
  const picks = publicPickCards(catalog);
  const categoryNames = Object.fromEntries(catalog.categories.map((category) => [category.id, category.name]));
  const priceLabel = printablePrice();
  const storyCards: TaxonomyCard[] = [];
  const seen = new Set<string>();
  for (const card of collectionItems) {
    if (seen.has(card.href)) continue;
    seen.add(card.href);
    storyCards.push(card);
  }
  for (const pick of picks) {
    if (seen.has(pick.href)) continue;
    seen.add(pick.href);
    storyCards.push({
      id: pick.slug,
      title: pick.title,
      description: "",
      href: pick.href,
      image: pick.image,
      count: 0,
      chips: [],
    });
  }
  const featured = storyCards.at(0) ?? picks.at(0);
  const shownIds = new Set(result.items.map((design) => design.id));
  const heroDesigns = heroFilmDesigns(
    queryPublicDesigns(catalog, {
      sort: "featured",
      page: 1,
      pageSize: HERO_FILM_COUNT + landing.designs.limit,
    }).items.filter((design) => !shownIds.has(design.id)),
  );
  const feedContent: Partial<Record<LandingBlockId, HomeFeedBlock["content"]>> = {
    filmstrip:
      heroDesigns.length > 0 ? <HomeDesignFilmstrip designs={heroDesigns} /> : undefined,
    categories: categoryItems.length > 0 ? <HomeCategoryMosaic items={categoryItems} /> : undefined,
    recent: <HomeRecentDesigns />,
    collections: storyCards.length > 0 ? <HomeCollections cards={storyCards} /> : undefined,
    features:
      featureItems.length > 0 ? (
        <section aria-label="ویژگی‌ها" className="space-y-3">
          <h2 className="text-lg font-black text-foreground">ویژگی‌ها</h2>
          <TaxonomyCards
            items={featureItems}
            style={landing.features.style}
            contained={landing.features.style === "bento"}
          />
        </section>
      ) : undefined,
  };
  const feed: HomeFeedBlock[] = landing.order.flatMap((id): HomeFeedBlock[] => {
    if (id === "designs") return landing.designs.visible ? [{ id }] : [];
    if (id === "filmstrip" && !landing.filmstrip.visible) return [];
    if (id === "recent" && !landing.recent.visible) return [];
    if (id === "categories" && !landing.categories.visible) return [];
    if (id === "collections" && !landing.collections.visible) return [];
    if (id === "features" && !landing.features.visible) return [];
    const content = feedContent[id];
    if (!content) return [];
    return [{ id, content }];
  });

  return (
    <main
      id="main"
      tabIndex={-1}
      className="home-storefront min-h-screen pb-16 pt-[5.75rem] outline-none xl:px-6 xl:pt-[7.75rem]">
      <div className="mx-auto flex w-full max-w-[90rem] flex-col gap-4">
        <NavSearch placeholder="جستجو در طرح‌ها..." className="mx-4 xl:mx-0 xl:hidden" />
        <HomeHighlights
          items={toPublicHighlights(readHighlights(), highlightLinkCatalog(catalog), highlightFileExists)}
        />
        <div className="flex flex-col gap-4 overflow-x-clip">
        <div className="overflow-x-clip">
          <HomeHero />
        </div>
        <div className="flex flex-col gap-4 px-4 sm:px-6 xl:px-0">

        <p className="text-sm leading-7 text-muted">
          <Link href="/create" className="font-bold text-foreground underline-offset-4 hover:underline">
            طراحی قاب اختصاصی
          </Link>
          {" یا "}
          <Link href="/designs" className="font-bold text-foreground underline-offset-4 hover:underline">
            طرح‌های آماده
          </Link>
          {" را انتخاب کنید. برای خرید مدل‌محور، "}
          <Link href="/phones/apple" className="font-bold text-foreground underline-offset-4 hover:underline">
            قاب آیفون
          </Link>
          {"، "}
          <Link href="/phones/samsung" className="font-bold text-foreground underline-offset-4 hover:underline">
            قاب سامسونگ
          </Link>
          {" و "}
          <Link href="/phones/xiaomi" className="font-bold text-foreground underline-offset-4 hover:underline">
            قاب شیائومی
          </Link>
          {" را باز کنید؛ برای تم‌ها هم از "}
          <Link href="/designs/category/iranian-art" className="font-bold text-foreground underline-offset-4 hover:underline">
            هنر ایرانی
          </Link>
          {" و "}
          <Link href="/designs/category/anime-manga" className="font-bold text-foreground underline-offset-4 hover:underline">
            انیمه
          </Link>
          {" شروع کنید."}
        </p>

        <HomeBenefits />

        <HomeDiscovery
          shell={publicBrowseShell(catalog)}
          query={{ q: query.q, sort: query.sort, attrs: query.attrs, page: query.page }}
          designs={result.items}
          categoryNames={categoryNames}
          priceLabel={priceLabel}
          total={result.total}
          designsVisible={landing.designs.visible}
          browsing={browsing}
          featured={
            featured
              ? {
                  title: featured.title,
                  href: featured.href,
                  image: featured.image,
                  description:
                    "description" in featured ? featured.description || featured.title : featured.title,
                }
              : null
          }
          rail={collectionRail(catalog)}
          feed={feed}
        />
        </div>
        </div>
      </div>
    </main>
  );
}

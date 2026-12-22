import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";

import { findPublishedAlbumCdProduct } from "@/lib/original-album-cd/logic";
import { albumCdHeroImage } from "@/lib/original-album-cd/schema";
import { readAlbumCdCatalog } from "@/lib/original-album-cd/store";
import { createPageMetadata } from "@/lib/seo/metadata";
import { formatToman } from "@/lib/shop/format";

export const dynamic = "force-dynamic";

type Props = {
  params: Promise<{ slug: string }>;
};

export async function generateMetadata({ params }: Props) {
  const { slug } = await params;
  const product = findPublishedAlbumCdProduct(readAlbumCdCatalog(), slug);
  if (!product) return {};
  return createPageMetadata({
    title: product.seoTitle || product.title,
    description: product.seoDescription || product.shortDescription || product.description,
    path: `/original_album_cd/${product.slug}`,
    ogImage: albumCdHeroImage(product) || undefined,
    noIndex: true,
  });
}

export default async function OriginalAlbumCdDetailPage({ params }: Props) {
  const { slug } = await params;
  const product = findPublishedAlbumCdProduct(readAlbumCdCatalog(), slug);
  if (!product) notFound();

  const hero = albumCdHeroImage(product);
  const extraImages = [
    ...product.mockups.map((mockup) => mockup.imagePath),
    product.originalImagePath,
    ...product.gallery,
  ].filter((path, index, list) => path && path !== hero && list.indexOf(path) === index);

  return (
    <main
      id="main"
      tabIndex={-1}
      className="min-h-screen bg-background px-4 pb-16 pt-[7.75rem] text-foreground outline-none sm:px-6 xl:pt-[8.5rem]"
    >
      <div className="mx-auto grid max-w-6xl gap-8 lg:grid-cols-2">
        <div className="space-y-4">
          <div className="relative aspect-[4/3] overflow-hidden rounded-3xl border border-border bg-surface">
            {hero ? (
              <Image
                src={hero}
                alt={product.alt || product.title}
                fill
                sizes="(min-width: 1024px) 40vw, 100vw"
                className="object-contain p-6"
                priority
              />
            ) : null}
          </div>
          {extraImages.length > 0 ? (
            <div className="grid grid-cols-3 gap-3">
              {extraImages.map((path) => (
                <div key={path} className="relative aspect-square overflow-hidden rounded-2xl border border-border bg-surface">
                  <Image src={path} alt={product.alt || product.title} fill sizes="160px" className="object-contain p-2" />
                </div>
              ))}
            </div>
          ) : null}
        </div>
        <div>
          <Link href="/original_album_cd" className="text-sm text-cyan-400">
            بازگشت به آلبوم سی‌دی
          </Link>
          <h1 className="mt-4 text-3xl font-black">{product.title}</h1>
          {product.price > 0 ? <p className="mt-3 text-xl font-bold text-cyan-400">{formatToman(product.price)}</p> : null}
          {product.shortDescription ? <p className="mt-4 text-muted">{product.shortDescription}</p> : null}
          {product.description ? <p className="mt-4 leading-8 text-foreground/90">{product.description}</p> : null}
        </div>
      </div>
    </main>
  );
}

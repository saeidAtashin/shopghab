import Image from "next/image";
import Link from "next/link";

import { listPublishedAlbumCdProducts } from "@/lib/original-album-cd/logic";
import { albumCdHeroThumb } from "@/lib/original-album-cd/schema";
import { readAlbumCdCatalog } from "@/lib/original-album-cd/store";
import { createPageMetadata } from "@/lib/seo/metadata";
import { formatToman } from "@/lib/shop/format";

const TITLE = "آلبوم سی‌دی";
const DESCRIPTION = "آلبوم‌های سی‌دی و دی‌وی‌دی با چاپ روی دیسک، قاب و داخل قاب.";

export const dynamic = "force-dynamic";

export const metadata = createPageMetadata({
  title: TITLE,
  description: DESCRIPTION,
  path: "/original_album_cd",
  noIndex: true,
});

export default function OriginalAlbumCdPage() {
  const products = listPublishedAlbumCdProducts(readAlbumCdCatalog());

  return (
    <main
      id="main"
      tabIndex={-1}
      className="min-h-screen bg-background px-4 pb-16 pt-[7.75rem] text-foreground outline-none sm:px-6 xl:pt-[8.5rem]"
    >
      <div className="mx-auto max-w-[90rem]">
        <h1 className="text-2xl font-black sm:text-3xl">{TITLE}</h1>
        <p className="mt-2 text-muted">{DESCRIPTION}</p>
        {products.length === 0 ? (
          <p className="mt-10 rounded-3xl border border-border bg-surface p-10 text-center text-muted">
            هنوز محصولی منتشر نشده است.
          </p>
        ) : (
          <div className="mt-8 grid grid-cols-2 gap-4 lg:grid-cols-3">
            {products.map((product) => {
              const image = albumCdHeroThumb(product);
              return (
                <Link
                  key={product.id}
                  href={`/original_album_cd/${product.slug}`}
                  className="group overflow-hidden rounded-2xl border border-border bg-card/60 transition hover:border-cyan-500/40"
                >
                  <div className="relative aspect-square bg-surface">
                    {image ? (
                      <Image
                        src={image}
                        alt={product.alt || product.title}
                        fill
                        sizes="(min-width: 1024px) 30vw, 50vw"
                        className="object-contain p-4"
                      />
                    ) : null}
                  </div>
                  <div className="p-4">
                    <h2 className="font-bold group-hover:text-cyan-400">{product.title}</h2>
                    {product.shortDescription ? (
                      <p className="mt-1 line-clamp-2 text-xs text-muted">{product.shortDescription}</p>
                    ) : null}
                    {product.price > 0 ? (
                      <p className="mt-3 font-bold text-cyan-400">{formatToman(product.price)}</p>
                    ) : null}
                  </div>
                </Link>
              );
            })}
          </div>
        )}
      </div>
    </main>
  );
}

import { NextResponse } from "next/server";

import { listPublishedAlbumCdProducts } from "@/lib/original-album-cd/logic";
import { albumCdHeroImage, albumCdHeroThumb } from "@/lib/original-album-cd/schema";
import { readAlbumCdCatalog } from "@/lib/original-album-cd/store";

export const dynamic = "force-dynamic";

export async function GET() {
  const products = listPublishedAlbumCdProducts(readAlbumCdCatalog()).map((product) => ({
    id: product.id,
    title: product.title,
    slug: product.slug,
    shortDescription: product.shortDescription,
    price: product.price,
    imagePath: albumCdHeroImage(product),
    thumbnailPath: albumCdHeroThumb(product),
    alt: product.alt || product.title,
  }));
  return NextResponse.json({ products });
}

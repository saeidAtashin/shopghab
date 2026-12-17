"use client";

import Image from "next/image";
import Link from "next/link";
import { X } from "lucide-react";

import { designedAssetUrl } from "@/lib/designed-assets";
import type { SavedDesign } from "@/lib/shop/saved-designs";

type Props = {
  id: string;
  title: string;
  description: string;
  empty: string;
  items: SavedDesign[];
  onRemove: (slug: string) => void;
};

export default function SavedDesignCarousel({
  id,
  title,
  description,
  empty,
  items,
  onRemove,
}: Props) {
  return (
    <section aria-labelledby={id} className="mb-10">
      <div className="mb-4">
        <h2 id={id} className="text-xl font-black text-white sm:text-2xl">
          {title}
        </h2>
        <p className="mt-2 text-xs leading-6 text-muted">{description}</p>
      </div>

      {items.length === 0 ? (
        <p className="rounded-2xl border border-white/[0.06] bg-white/[0.025] px-4 py-5 text-sm leading-7 text-muted">
          {empty}
        </p>
      ) : (
        <div
          className="flex snap-x snap-mandatory gap-3 overflow-x-auto pb-2 [scrollbar-width:thin]"
          aria-roledescription="carousel"
        >
          {items.map((item) => (
            <article
              key={item.slug}
              className="relative w-40 shrink-0 snap-start overflow-hidden rounded-2xl border border-white/[0.08] bg-white/[0.03] sm:w-44"
            >
              <button
                type="button"
                aria-label={`حذف ${item.title}`}
                onClick={() => onRemove(item.slug)}
                className="absolute left-2 top-2 z-10 inline-flex h-7 w-7 items-center justify-center rounded-full bg-black/55 text-white transition hover:bg-black/75"
              >
                <X className="h-3.5 w-3.5" aria-hidden />
              </button>
              <Link
                href={`/designs/${item.slug}`}
                className="flex h-full flex-col focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-cyan-400/70"
              >
                <div className="relative aspect-[4/5] overflow-hidden bg-[#0B1224]">
                  {item.image ? (
                    <Image
                      src={designedAssetUrl(item.image)}
                      alt={item.title}
                      fill
                      sizes="176px"
                      className="origin-center scale-200 object-contain"
                    />
                  ) : (
                    <span className="flex h-full items-center justify-center text-xs text-muted">
                      بدون تصویر
                    </span>
                  )}
                </div>
                <span className="line-clamp-2 px-3 py-2.5 text-sm font-bold text-white">
                  {item.title}
                </span>
              </Link>
            </article>
          ))}
        </div>
      )}
    </section>
  );
}

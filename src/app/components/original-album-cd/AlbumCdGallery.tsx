"use client";

import Image from "next/image";
import { useState } from "react";

type Frame = { src: string; thumb: string };

export default function AlbumCdGallery({ images, alt }: { images: Frame[]; alt: string }) {
  const [activeIndex, setActiveIndex] = useState(0);
  const active = images[activeIndex] ?? images[0];

  if (!active) return null;

  return (
    <div className="space-y-4">
      <div className="relative aspect-[4/3] overflow-hidden rounded-3xl border border-border bg-surface">
        <Image
          src={active.src}
          alt={alt}
          fill
          sizes="(min-width: 1024px) 40vw, 100vw"
          className="object-contain p-6"
          priority
        />
      </div>
      {images.length > 1 ? (
        <div className="grid grid-cols-3 gap-3 sm:grid-cols-5">
          {images.map((frame, index) => {
            const selected = index === activeIndex;
            return (
              <button
                key={frame.src}
                type="button"
                onClick={() => setActiveIndex(index)}
                aria-label={`نمایش تصویر ${index + 1}`}
                aria-current={selected ? "true" : undefined}
                className={`relative aspect-[4/3] overflow-hidden rounded-2xl border bg-surface ${
                  selected ? "border-cyan-400" : "border-border hover:border-cyan-500/40"
                }`}
              >
                <Image src={frame.thumb} alt="" fill sizes="160px" className="object-contain p-2" />
              </button>
            );
          })}
        </div>
      ) : null}
    </div>
  );
}

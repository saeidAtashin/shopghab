"use client";

import Image from "next/image";
import Link from "next/link";

import { useAuth } from "@/app/context/AuthContext";
import { useSavedDesigns } from "@/app/hooks/useSavedDesigns";
import { designedAssetUrl } from "@/lib/designed-assets";

const RECENT_LIMIT = 12;

export default function HomeRecentDesigns() {
  const { user } = useAuth();
  const phone = user?.phone ?? user?.phone_number;
  const { recent } = useSavedDesigns(phone);
  const items = recent.slice(0, RECENT_LIMIT);

  if (!phone || items.length === 0) return null;

  return (
    <section aria-label="قبلاً مشاهده‌شده">
      <div className="mb-3 flex items-center justify-between gap-3">
        <h2 className="text-lg font-black text-foreground">قبلاً مشاهده‌شده</h2>
        <Link href="/dashboard" className="text-sm font-bold text-[#C4C0FF] hover:underline">
          داشبورد
        </Link>
      </div>
      <div className="flex gap-3 overflow-x-auto pb-1 [scrollbar-width:thin]">
        {items.map((item) => (
          <Link
            key={item.slug}
            href={`/designs/${item.slug}`}
            className="w-36 shrink-0 overflow-hidden rounded-2xl border border-border bg-card sm:w-40"
          >
            <span className="relative block aspect-[3/4] bg-surface">
              {item.image ? (
                <Image
                  src={designedAssetUrl(item.image)}
                  alt=""
                  fill
                  sizes="160px"
                  className="object-cover"
                />
              ) : null}
            </span>
            <span className="line-clamp-2 block px-2 py-2 text-xs font-bold text-foreground">
              {item.title}
            </span>
          </Link>
        ))}
      </div>
    </section>
  );
}

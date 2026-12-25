"use client";

import { useRef, useState, type KeyboardEvent } from "react";

import type { PublicHighlight } from "@/lib/highlights/links";
import { cn } from "@/lib/utils";

import HighlightCover from "./HighlightCover";
import HighlightStoryViewer from "./HighlightStoryViewer";

type ActiveStory = { index: number; slide: number };

export default function HomeHighlights({ items }: { items: PublicHighlight[] }) {
  const scrollerRef = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState<ActiveStory | null>(null);
  const count = items.length;

  if (count === 0) return null;

  function onKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    const scroller = scrollerRef.current;
    if (!scroller) return;
    const step = 120;
    if (event.key === "ArrowRight") {
      event.preventDefault();
      scroller.scrollBy({ left: step, behavior: "smooth" });
    } else if (event.key === "ArrowLeft") {
      event.preventDefault();
      scroller.scrollBy({ left: -step, behavior: "smooth" });
    }
  }

  return (
    <section aria-label="هایلایت‌ها" className="px-4 xl:px-0">
      <div
        ref={scrollerRef}
        tabIndex={0}
        onKeyDown={onKeyDown}
        className={cn(
          "overflow-x-auto overscroll-x-contain pb-1 outline-none",
          "[scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden",
        )}
      >
        <ul
          className={cn(
            "flex w-max min-w-full items-start gap-4 sm:gap-5",
            count <= 6 ? "justify-center" : "justify-start",
          )}
        >
          {items.map((item, index) => (
            <li key={item.id} className={item.shape === "oval" ? "w-[5.75rem] shrink-0" : "w-[4.85rem] shrink-0"}>
              <button
                type="button"
                className="flex w-full flex-col items-center gap-2 text-center transition hover:opacity-90"
                onClick={() => setActive({ index, slide: 0 })}
              >
                <HighlightCover src={item.coverSrc} shape={item.shape} />
                <span className="line-clamp-2 w-full text-[0.7rem] font-semibold leading-5 text-foreground sm:text-xs">
                  {item.title}
                </span>
              </button>
            </li>
          ))}
        </ul>
      </div>
      {active ? (
        <HighlightStoryViewer
          items={items}
          index={active.index}
          slide={active.slide}
          onChange={(index, slide) => setActive((current) => (current ? { ...current, index, slide } : current))}
          onClose={() => setActive(null)}
        />
      ) : null}
    </section>
  );
}

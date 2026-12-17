"use client";

import { useEffect, useRef, useState } from "react";

import type { PublicHighlight } from "@/lib/highlights/links";

import HighlightStoryViewer from "./HighlightStoryViewer";

export default function HomeHighlights({ items }: { items: PublicHighlight[] }) {
  const scrollerRef = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState<{ index: number; slide: number; origin: { x: number; y: number } } | null>(
    null,
  );

  useEffect(() => {
    const scroller = scrollerRef.current;
    if (!scroller) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let frame = 0;

    const layout = () => {
      frame = 0;
      const mid = scroller.getBoundingClientRect().left + scroller.clientWidth / 2;
      for (const node of scroller.querySelectorAll<HTMLElement>("[data-highlight]")) {
        if (reduced) {
          node.style.transform = "none";
          continue;
        }
        const rect = node.getBoundingClientRect();
        const offset = (rect.left + rect.width / 2 - mid) / Math.max(rect.width, 1);
        const clamped = Math.max(-2.2, Math.min(2.2, offset));
        node.style.transform = `rotateY(${(-clamped * 28).toFixed(2)}deg) translateZ(${(-Math.abs(clamped) * 36).toFixed(1)}px)`;
      }
    };

    const requestLayout = () => {
      if (frame) return;
      frame = window.requestAnimationFrame(layout);
    };

    layout();
    scroller.addEventListener("scroll", requestLayout, { passive: true });
    window.addEventListener("resize", requestLayout);
    return () => {
      if (frame) window.cancelAnimationFrame(frame);
      scroller.removeEventListener("scroll", requestLayout);
      window.removeEventListener("resize", requestLayout);
    };
  }, [items]);

  if (items.length === 0) return null;

  return (
    <section aria-label="هایلایت‌ها" className="px-4 xl:px-0">
      <div
        ref={scrollerRef}
        className="flex gap-5 overflow-x-auto pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        {items.map((item, index) => (
          <div key={item.id} className="w-[4.75rem] shrink-0 snap-center" style={{ perspective: "320px" }}>
            <button
              type="button"
              data-highlight=""
              className="flex w-full flex-col items-center gap-2 text-center will-change-transform"
              onClick={(event) => {
                const rect = event.currentTarget.getBoundingClientRect();
                setActive({
                  index,
                  slide: 0,
                  origin: {
                    x: rect.left + rect.width / 2 - window.innerWidth / 2,
                    y: rect.top + rect.height / 2 - window.innerHeight / 2,
                  },
                });
              }}
            >
              <span className="grid size-[4.5rem] place-items-center rounded-full bg-[conic-gradient(from_180deg,#f9ce34,#ee2a7b,#6228d7,#f9ce34)] p-[3px] shadow-[0_18px_30px_-18px_rgba(98,40,215,0.95)]">
                <span className="block size-full overflow-hidden rounded-full bg-[#080D18] p-[2px]">
                  <img src={item.coverSrc} alt="" className="size-full rounded-full object-cover" />
                </span>
              </span>
              <span className="line-clamp-2 w-full text-xs font-semibold leading-5 text-foreground">{item.title}</span>
            </button>
          </div>
        ))}
      </div>
      {active ? (
        <HighlightStoryViewer
          items={items}
          index={active.index}
          slide={active.slide}
          origin={active.origin}
          onChange={(index, slide) => setActive((current) => (current ? { ...current, index, slide } : current))}
          onClose={() => setActive(null)}
        />
      ) : null}
    </section>
  );
}

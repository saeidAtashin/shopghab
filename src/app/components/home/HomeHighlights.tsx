"use client";

import { useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from "react";

import type { PublicHighlight } from "@/lib/highlights/links";
import { cn } from "@/lib/utils";

import HighlightCover from "./HighlightCover";
import HighlightStoryViewer from "./HighlightStoryViewer";

const ITEM_WIDTH = 90;
const ITEM_GAP = 28;
const DRAG_THRESHOLD = 8;

type ActiveStory = { index: number; slide: number; origin: { x: number; y: number } };

export default function HomeHighlights({ items }: { items: PublicHighlight[] }) {
  const stageRef = useRef<HTMLDivElement>(null);
  const spinRef = useRef(0);
  const frameRef = useRef(0);
  const reducedRef = useRef(false);
  const dragRef = useRef({
    pointerId: -1,
    startX: 0,
    startY: 0,
    lastX: 0,
    lastTime: 0,
    moved: 0,
    velocity: 0,
    mode: "idle" as "idle" | "pending" | "rotate" | "scroll",
  });
  const [spin, setSpin] = useState(0);
  const [active, setActive] = useState<ActiveStory | null>(null);
  const count = items.length;
  const radius = ringRadius(count);

  useEffect(() => {
    reducedRef.current = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    return () => cancelAnimationFrame(frameRef.current);
  }, []);

  if (count === 0) return null;

  function applySpin(next: number) {
    spinRef.current = next;
    setSpin(next);
  }

  function stopInertia() {
    cancelAnimationFrame(frameRef.current);
    frameRef.current = 0;
  }

  function coast(velocity: number) {
    if (reducedRef.current || Math.abs(velocity) < 0.02) return;
    let current = velocity;
    const step = () => {
      current *= 0.9;
      if (Math.abs(current) < 0.04) {
        frameRef.current = 0;
        return;
      }
      applySpin(spinRef.current + current);
      frameRef.current = requestAnimationFrame(step);
    };
    frameRef.current = requestAnimationFrame(step);
  }

  function onPointerDown(event: ReactPointerEvent<HTMLDivElement>) {
    if (count < 2) return;
    stopInertia();
    dragRef.current = {
      pointerId: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      lastX: event.clientX,
      lastTime: performance.now(),
      moved: 0,
      velocity: 0,
      mode: "pending",
    };
  }

  function onPointerMove(event: ReactPointerEvent<HTMLDivElement>) {
    const drag = dragRef.current;
    if (drag.pointerId !== event.pointerId || drag.mode === "idle" || drag.mode === "scroll") return;
    if (drag.mode === "pending") {
      const travelX = event.clientX - drag.startX;
      const travelY = event.clientY - drag.startY;
      if (Math.hypot(travelX, travelY) < DRAG_THRESHOLD) return;
      if (Math.abs(travelY) > Math.abs(travelX)) {
        drag.mode = "scroll";
        return;
      }
      drag.mode = "rotate";
      drag.lastX = event.clientX;
      drag.lastTime = performance.now();
      stageRef.current?.setPointerCapture(event.pointerId);
      return;
    }
    const dx = event.clientX - drag.lastX;
    const now = performance.now();
    const elapsed = Math.max(16, now - drag.lastTime);
    const delta = (dx * 180) / (Math.PI * radius);
    drag.moved += Math.abs(dx);
    drag.velocity = Math.max(-6, Math.min(6, (delta / elapsed) * 16));
    drag.lastX = event.clientX;
    drag.lastTime = now;
    applySpin(spinRef.current + delta);
  }

  function endDrag(event: ReactPointerEvent<HTMLDivElement>) {
    const drag = dragRef.current;
    if (drag.pointerId !== event.pointerId) return;
    const velocity = drag.velocity;
    const dragged = drag.mode === "rotate" && drag.moved >= DRAG_THRESHOLD;
    drag.pointerId = -1;
    if (dragged) coast(velocity);
  }

  function openStory(index: number, target: HTMLElement) {
    const rect = target.getBoundingClientRect();
    setActive({
      index,
      slide: 0,
      origin: {
        x: rect.left + rect.width / 2 - window.innerWidth / 2,
        y: rect.top + rect.height / 2 - window.innerHeight / 2,
      },
    });
  }

  function onKeyDown(event: React.KeyboardEvent<HTMLDivElement>) {
    if (count < 2) return;
    const step = 360 / count;
    if (event.key === "ArrowRight") {
      event.preventDefault();
      stopInertia();
      applySpin(spinRef.current + step);
    } else if (event.key === "ArrowLeft") {
      event.preventDefault();
      stopInertia();
      applySpin(spinRef.current - step);
    }
  }

  return (
    <section aria-label="هایلایت‌ها" className="px-4 xl:px-0">
      <div
        ref={stageRef}
        tabIndex={0}
        className="relative mx-auto h-44 w-full touch-pan-y outline-none select-none [perspective:1200px]"
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={endDrag}
        onPointerCancel={endDrag}
        onKeyDown={onKeyDown}
      >
        <div className="absolute inset-0 [transform-style:preserve-3d]">
          {items.map((item, index) => {
            const theta = count === 1 ? 0 : (360 / count) * index;
            const front = Math.cos(((theta + spin) * Math.PI) / 180);
            const placed =
              count === 1
                ? "translate(-50%, -50%)"
                : `rotateY(${theta + spin}deg) translateZ(${radius}px) rotateY(${-0.75 * (theta + spin)}deg) translate(-50%, -50%)`;
            const opacity = count === 1 ? 1 : front <= 0 ? 0 : 0.45 + 0.55 * front;
            return (
              <div
                key={item.id}
                className={cn(
                  "absolute top-1/2 left-1/2",
                  item.shape === "oval" ? "w-[5.6rem]" : "w-[4.75rem]",
                )}
                style={{
                  transform: placed,
                  opacity,
                  pointerEvents: front > 0.2 ? "auto" : "none",
                }}
              >
                <button
                  type="button"
                  className="flex w-full flex-col items-center gap-2 text-center"
                  onClick={(event) => {
                    if (dragRef.current.mode === "rotate" || dragRef.current.mode === "scroll") {
                      event.preventDefault();
                      dragRef.current.mode = "idle";
                      dragRef.current.moved = 0;
                      return;
                    }
                    openStory(index, event.currentTarget);
                  }}
                >
                  <HighlightCover src={item.coverSrc} shape={item.shape} />
                  <span className="line-clamp-2 w-full text-xs font-semibold leading-5 text-foreground">
                    {item.title}
                  </span>
                </button>
              </div>
            );
          })}
        </div>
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

function ringRadius(count: number): number {
  if (count < 2) return 0;
  const needed = (ITEM_WIDTH + ITEM_GAP) / (2 * Math.sin(Math.PI / count));
  return Math.max(168, needed);
}

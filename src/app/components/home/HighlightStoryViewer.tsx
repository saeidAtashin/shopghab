"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";

import type { PublicHighlight } from "@/lib/highlights/links";
import { lockPageScroll } from "@/lib/scroll-lock";

import HighlightCover from "./HighlightCover";

type Props = {
  items: PublicHighlight[];
  index: number;
  slide: number;
  onChange: (index: number, slide: number) => void;
  onClose: () => void;
};

export default function HighlightStoryViewer({ items, index, slide, onChange, onClose }: Props) {
  const highlight = items[index];
  const current = highlight?.slides[slide];
  const videoRef = useRef<HTMLVideoElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const dialogRef = useRef<HTMLDivElement>(null);
  const elapsed = useRef(0);
  const onAdvance = useRef<(delta: number) => void>(() => {});
  const onCloseRef = useRef(onClose);
  const startX = useRef(0);
  const [entered, setEntered] = useState(false);
  const [holding, setHolding] = useState(false);
  const [hidden, setHidden] = useState(false);
  const [muted, setMuted] = useState(true);
  const [progress, setProgress] = useState(0);
  const paused = holding || hidden;

  onCloseRef.current = onClose;

  onAdvance.current = (delta: number) => {
    if (!highlight) return;
    const nextSlide = slide + delta;
    if (nextSlide >= 0 && nextSlide < highlight.slides.length) {
      onChange(index, nextSlide);
      return;
    }
    const nextIndex = index + delta;
    const neighbor = items[nextIndex];
    if (neighbor) {
      onChange(nextIndex, delta > 0 ? 0 : neighbor.slides.length - 1);
      return;
    }
    if (delta > 0) onClose();
  };

  const slideId = current?.id;
  const slideKind = current?.kind;
  const durationMs = current?.durationMs ?? null;

  useEffect(() => {
    elapsed.current = 0;
    setProgress(0);
  }, [highlight?.id, slideId]);

  useEffect(() => {
    const unlock = lockPageScroll();
    const previous = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    closeRef.current?.focus();
    const frame = window.requestAnimationFrame(() => setEntered(true));
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onCloseRef.current();
      if (event.key === "ArrowLeft") onAdvance.current(1);
      if (event.key === "ArrowRight") onAdvance.current(-1);
      if (event.key !== "Tab") return;
      const dialog = dialogRef.current;
      if (!dialog) return;
      const controls = [...dialog.querySelectorAll<HTMLElement>("[data-story-control]")];
      const first = controls[0];
      const last = controls[controls.length - 1];
      if (!first || !last) return;
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };
    const onVisibility = () => setHidden(document.hidden);
    window.addEventListener("keydown", onKey);
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      unlock();
      window.cancelAnimationFrame(frame);
      window.removeEventListener("keydown", onKey);
      document.removeEventListener("visibilitychange", onVisibility);
      previous?.focus();
    };
  }, []);

  useEffect(() => {
    if (slideKind === "video" || paused || !durationMs) return;
    const started = performance.now();
    let frame = 0;
    const tick = (now: number) => {
      const value = Math.min(1, (elapsed.current + now - started) / durationMs);
      setProgress(value);
      if (value >= 1) {
        onAdvance.current(1);
        return;
      }
      frame = window.requestAnimationFrame(tick);
    };
    frame = window.requestAnimationFrame(tick);
    return () => {
      elapsed.current += performance.now() - started;
      window.cancelAnimationFrame(frame);
    };
  }, [slideId, slideKind, durationMs, paused]);

  useEffect(() => {
    const video = videoRef.current;
    if (!video || current?.kind !== "video") return;
    video.muted = muted;
    if (paused) video.pause();
    else void video.play().catch(() => {});
  }, [current, muted, paused]);

  if (!highlight || !current) return null;

  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const dialog = (
    <div
      className="fixed inset-0 z-[80] bg-black/80"
      style={{
        opacity: entered || reduced ? 1 : 0,
        transition: reduced ? undefined : "opacity 180ms ease",
      }}
    >
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-label={highlight.title}
        className="absolute inset-0 overflow-hidden bg-black text-white"
        style={{
          opacity: entered || reduced ? 1 : 0,
          transform: entered || reduced ? "none" : "translateY(12px)",
          transition: reduced ? undefined : "opacity 220ms ease, transform 220ms ease",
        }}
        onPointerDown={(event) => {
          if (isControl(event.target)) return;
          setHolding(true);
          startX.current = event.clientX;
        }}
        onPointerUp={(event) => {
          if (isControl(event.target)) return;
          setHolding(false);
          const delta = event.clientX - startX.current;
          if (delta <= -48) onAdvance.current(1);
          else if (delta >= 48) onAdvance.current(-1);
          else {
            const rect = event.currentTarget.getBoundingClientRect();
            onAdvance.current(event.clientX < rect.left + rect.width / 2 ? 1 : -1);
          }
        }}
        onPointerCancel={() => setHolding(false)}
      >
        {current.kind === "video" ? (
          <video
            ref={videoRef}
            key={current.id}
            src={current.src}
            poster={highlight.coverSrc}
            className="size-full object-contain"
            playsInline
            muted={muted}
            onTimeUpdate={(event) => {
              const video = event.currentTarget;
              if (!video.duration) return;
              setProgress(Math.min(1, video.currentTime / video.duration));
            }}
            onEnded={() => onAdvance.current(1)}
          />
        ) : (
          <img
            src={current.src}
            alt=""
            className={`size-full ${current.kind === "banner" ? "object-contain" : "object-cover"}`}
          />
        )}

        <div className="pointer-events-none absolute inset-x-0 top-0 bg-gradient-to-b from-black/70 to-transparent p-3">
          <div className="mb-3 flex gap-1">
            {highlight.slides.map((item, itemIndex) => (
              <span key={item.id} className="h-0.5 flex-1 overflow-hidden rounded-full bg-white/30">
                <span
                  className="block h-full bg-white"
                  style={{
                    width: itemIndex < slide ? "100%" : itemIndex === slide ? `${progress * 100}%` : "0%",
                  }}
                />
              </span>
            ))}
          </div>
          <div className="pointer-events-auto flex items-center justify-between gap-3">
            <div className="flex min-w-0 items-center gap-2">
              <HighlightCover src={highlight.coverSrc} shape={highlight.shape} size="avatar" />
              <p className="truncate text-sm font-bold">{highlight.title}</p>
            </div>
            <button
              ref={closeRef}
              type="button"
              data-story-control=""
              className="rounded-full bg-white/15 px-3 py-1 text-sm font-bold"
              onClick={onClose}
            >
              بستن
            </button>
          </div>
        </div>

        {current.kind === "video" ? (
          <button
            type="button"
            data-story-control=""
            className="absolute bottom-24 end-4 rounded-full bg-white/15 px-3 py-2 text-sm font-bold"
            onClick={() => setMuted((value) => !value)}
          >
            {muted ? "روشن کردن صدا" : "قطع صدا"}
          </button>
        ) : null}

        {current.href && current.ctaLabel ? (
          <Link
            href={current.href}
            data-story-control=""
            className="absolute bottom-8 left-1/2 -translate-x-1/2 rounded-full bg-white px-6 py-3 text-sm font-bold text-black"
          >
            {current.ctaLabel}
          </Link>
        ) : null}
      </div>
    </div>
  );

  return createPortal(dialog, document.body);
}

function isControl(target: EventTarget | null): boolean {
  return target instanceof Element && Boolean(target.closest("[data-story-control]"));
}

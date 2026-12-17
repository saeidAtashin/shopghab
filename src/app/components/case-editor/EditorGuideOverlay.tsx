"use client";

import { useCallback, useEffect, useLayoutEffect, useState } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion } from "framer-motion";

import type { EditorGuideStep } from "@/app/components/case-editor/editor-guide-steps";
import { lockPageScroll } from "@/lib/scroll-lock";

const SPOTLIGHT_PADDING = 8;

type SpotlightRect = {
  top: number;
  left: number;
  width: number;
  height: number;
};

type DimBar = {
  top: number;
  left: number;
  width: number;
  height: number;
};

type Props = {
  open: boolean;
  steps: EditorGuideStep[];
  lockLayerId: string | null;
  onClose: () => void;
  onComplete: () => void;
  onPrepareStep: (step: EditorGuideStep) => void;
  suspended?: boolean;
};

function findGuideTarget(selector: string): Element | null {
  const nodes = document.querySelectorAll(`[data-editor-guide="${selector}"]`);
  if (nodes.length === 0) return null;

  let best: Element | null = null;
  let bestArea = 0;

  nodes.forEach((node) => {
    const rect = node.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;
    const area = rect.width * rect.height;
    if (area > bestArea) {
      bestArea = area;
      best = node;
    }
  });

  return best;
}

function measureTarget(selector: string): SpotlightRect | null {
  const el = findGuideTarget(selector);
  if (!el) return null;

  const rect = el.getBoundingClientRect();
  if (rect.width <= 0 || rect.height <= 0) return null;

  const top = Math.max(0, rect.top - SPOTLIGHT_PADDING);
  const left = Math.max(0, rect.left - SPOTLIGHT_PADDING);
  const right = Math.min(window.innerWidth, rect.right + SPOTLIGHT_PADDING);
  const bottom = Math.min(window.innerHeight, rect.bottom + SPOTLIGHT_PADDING);

  return {
    top,
    left,
    width: Math.max(0, right - left),
    height: Math.max(0, bottom - top),
  };
}

function getDimBars(rect: SpotlightRect, viewport: { width: number; height: number }): DimBar[] {
  const right = rect.left + rect.width;
  const bottom = rect.top + rect.height;

  return [
    { top: 0, left: 0, width: viewport.width, height: Math.max(0, rect.top) },
    { top: rect.top, left: 0, width: Math.max(0, rect.left), height: rect.height },
    {
      top: rect.top,
      left: right,
      width: Math.max(0, viewport.width - right),
      height: rect.height,
    },
    {
      top: bottom,
      left: 0,
      width: viewport.width,
      height: Math.max(0, viewport.height - bottom),
    },
  ];
}

function clamp(value: number, min: number, max: number) {
  return Math.min(Math.max(value, min), max);
}

function cardOverlaps(top: number, left: number, width: number, height: number, rect: SpotlightRect) {
  return (
    left < rect.left + rect.width &&
    left + width > rect.left &&
    top < rect.top + rect.height &&
    top + height > rect.top
  );
}

function getTooltipStyle(
  rect: SpotlightRect | null,
  viewport: { width: number; height: number },
): React.CSSProperties {
  const cardWidth = Math.min(352, Math.max(0, viewport.width - 32));
  const cardHeight = 176;
  const gap = 12;

  if (!rect || viewport.width <= 0) {
    return {
      position: "fixed",
      top: "50%",
      left: "50%",
      transform: "translate(-50%, -50%)",
      maxWidth: "min(22rem, calc(100vw - 2rem))",
    };
  }

  const centeredLeft = clamp(
    rect.left + rect.width / 2 - cardWidth / 2,
    16,
    Math.max(16, viewport.width - cardWidth - 16),
  );
  const sideTop = clamp(rect.top, 16, Math.max(16, viewport.height - cardHeight - 16));

  const candidates: Array<{ top: number; left: number; maxHeight?: number }> = [
    { top: rect.top - cardHeight - gap, left: centeredLeft },
    { top: rect.top + rect.height + gap, left: centeredLeft },
    { top: sideTop, left: rect.left + rect.width + gap },
    { top: sideTop, left: rect.left - cardWidth - gap },
  ];

  const chosen = candidates.find((candidate) => {
    const height = candidate.maxHeight ?? cardHeight;
    if (candidate.top < 8 || candidate.left < 8) return false;
    if (candidate.left + cardWidth > viewport.width - 8) return false;
    if (candidate.top + height > viewport.height - 8) return false;
    return !cardOverlaps(candidate.top, candidate.left, cardWidth, height, rect);
  }) ?? {
    top: Math.max(8, viewport.height - cardHeight - 8),
    left: centeredLeft,
  };

  return {
    position: "fixed",
    top: Math.max(8, chosen.top),
    left: chosen.left,
    width: cardWidth,
    maxHeight: chosen.maxHeight,
    overflowY: chosen.maxHeight ? "auto" : undefined,
  };
}

export default function EditorGuideOverlay({
  open,
  steps,
  lockLayerId,
  onClose,
  onComplete,
  onPrepareStep,
  suspended = false,
}: Props) {
  const [mounted, setMounted] = useState(false);
  const [stepIndex, setStepIndex] = useState(0);
  const [spotlightRect, setSpotlightRect] = useState<SpotlightRect | null>(null);
  const [viewport, setViewport] = useState({ width: 0, height: 0 });

  const step = steps[stepIndex];
  const isLastStep = stepIndex >= steps.length - 1;
  const isModalStep = step?.kind === "modal";

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (!open) return;
    return lockPageScroll();
  }, [open]);

  const updateMeasurements = useCallback(() => {
    const nextViewport = { width: window.innerWidth, height: window.innerHeight };
    setViewport(nextViewport);

    if (!step || step.kind === "modal") {
      setSpotlightRect(null);
      return;
    }

    setSpotlightRect(measureTarget(step.target));
  }, [step]);

  useEffect(() => {
    if (!open) {
      setStepIndex(0);
      setSpotlightRect(null);
    }
  }, [open]);

  useLayoutEffect(() => {
    if (!open || !step) return;
    onPrepareStep(step);
  }, [open, step, onPrepareStep]);

  useEffect(() => {
    if (!open || !step || step.kind === "modal") return;

    updateMeasurements();
    let tries = 0;
    const timer = window.setInterval(() => {
      tries += 1;
      updateMeasurements();
      if (tries >= 12) window.clearInterval(timer);
    }, 120);

    return () => window.clearInterval(timer);
  }, [open, step, updateMeasurements]);

  useEffect(() => {
    if (!open) return;

    const handleResize = () => updateMeasurements();
    window.addEventListener("resize", handleResize);
    window.addEventListener("scroll", handleResize, true);

    const observer = new ResizeObserver(() => updateMeasurements());
    document.querySelectorAll("[data-editor-guide]").forEach((node) => {
      observer.observe(node);
    });

    return () => {
      window.removeEventListener("resize", handleResize);
      window.removeEventListener("scroll", handleResize, true);
      observer.disconnect();
    };
  }, [open, stepIndex, updateMeasurements]);

  const handleSkip = useCallback(() => {
    onComplete();
    onClose();
  }, [onComplete, onClose]);

  const handleNext = useCallback(() => {
    let next = stepIndex + 1;
    while (steps[next]?.id === "lock" && !lockLayerId) next += 1;
    if (next >= steps.length) {
      onComplete();
      onClose();
      return;
    }
    setStepIndex(next);
  }, [stepIndex, steps, lockLayerId, onComplete, onClose]);

  if (!mounted || !open || !step || suspended) return null;

  const tooltipStyle = isModalStep
    ? {
        position: "fixed" as const,
        top: "50%",
        left: "50%",
        transform: "translate(-50%, -50%)",
        maxWidth: "min(22rem, calc(100vw - 2rem))",
      }
    : getTooltipStyle(spotlightRect, viewport);

  const dimBars =
    !isModalStep && spotlightRect && viewport.width > 0
      ? getDimBars(spotlightRect, viewport)
      : null;

  return createPortal(
    <div className="pointer-events-none fixed inset-0 z-[70]" role="dialog" aria-modal="true" aria-labelledby="editor-guide-title">
      {dimBars ? (
        dimBars.map((bar, index) => (
          <div
            key={`${stepIndex}-dim-${index}`}
            className="pointer-events-auto fixed bg-black/60"
            style={{
              top: bar.top,
              left: bar.left,
              width: bar.width,
              height: bar.height,
            }}
            onClick={handleSkip}
            aria-hidden
          />
        ))
      ) : (
        <div
          className="pointer-events-auto fixed inset-0 bg-black/60"
          onClick={handleSkip}
          aria-hidden
        />
      )}

      {!isModalStep && spotlightRect ? (
        <div
          className="pointer-events-none fixed rounded-xl ring-2 ring-cyan-400/80 motion-safe:animate-pulse"
          style={{
            top: spotlightRect.top,
            left: spotlightRect.left,
            width: spotlightRect.width,
            height: spotlightRect.height,
          }}
          aria-hidden
        />
      ) : null}

      <AnimatePresence mode="wait">
        <motion.div
          key={step.id}
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -8 }}
          transition={{ duration: 0.2 }}
          style={tooltipStyle}
          className="pointer-events-auto z-[71] rounded-2xl border border-cyan-500/30 bg-card/95 p-4 shadow-xl sm:p-5"
          onClick={(event) => event.stopPropagation()}
        >
          <p className="text-[10px] font-medium text-cyan-400/90">
            {stepIndex + 1} / {steps.length}
          </p>
          <h2 id="editor-guide-title" className="mt-1 text-sm font-bold text-foreground">
            {step.title}
          </h2>
          <p className="mt-2 text-xs leading-relaxed text-muted">{step.body}</p>

          <div className="mt-4 flex items-center gap-2">
            <button
              type="button"
              onClick={handleNext}
              className="min-h-10 flex-1 rounded-xl bg-cyan-500 px-4 py-2 text-sm font-semibold text-black transition hover:bg-cyan-400"
            >
              {isLastStep ? "شروع طراحی" : "بعدی"}
            </button>
            {!isLastStep ? (
              <button
                type="button"
                onClick={handleSkip}
                className="min-h-10 rounded-xl border border-border px-3 py-2 text-xs text-muted transition hover:border-cyan-500/40 hover:text-foreground"
              >
                رد کردن
              </button>
            ) : null}
          </div>
        </motion.div>
      </AnimatePresence>
    </div>,
    document.body,
  );
}

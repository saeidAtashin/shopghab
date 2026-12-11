"use client";

import type { ReactNode } from "react";
import Link from "next/link";
import { Check } from "lucide-react";

import { DesignRoutePendingLabel } from "@/app/components/ui/DesignRouteLoading";
import { modelPickerName } from "@/lib/cases/model-label";
import type { PhoneModel } from "@/lib/cases/types";
import { designRouteLoaderProps } from "@/lib/route-navigation";
import { cn } from "@/lib/utils";
import { PhoneBackSvg } from "./PhoneBackSvg";

type Props = {
  model: PhoneModel;
  href?: string;
  onClick?: () => void;
  selected?: boolean;
  pending?: boolean;
  routeLoader?: boolean;
  namePrefix?: string;
  badge?: string;
  className?: string;
};

function modelPlateParts(name: string): { lead: string; rest: string } {
  const trimmed = name.trim();
  const splitAt = trimmed.indexOf(" ");

  if (splitAt <= 0) return { lead: trimmed, rest: "" };

  return {
    lead: trimmed.slice(0, splitAt),
    rest: trimmed.slice(splitAt + 1).trim(),
  };
}

export function PickerPhone({
  model,
  className,
}: {
  model: PhoneModel;
  className?: string;
}) {
  return (
    <PhoneBackSvg
      model={model}
      className={className}
      bodyFill="#f4f4f7"
      logoFill="rgba(17,17,17,0.08)"
    />
  );
}

export default function ModelPickerCard({
  model,
  href,
  onClick,
  selected = false,
  pending = false,
  routeLoader = false,
  namePrefix = "",
  badge,
  className,
}: Props) {
  const names = modelPickerName(model);
  const plate = modelPlateParts(names.name);
  const caption = namePrefix.trim();

  const shell = cn(
    "group relative flex min-w-0 w-full flex-col overflow-hidden rounded-2xl border p-2 text-center transition-all duration-200",
    "bg-card/70 hover:-translate-y-0.5 hover:border-cyan-500/50 hover:bg-card hover:shadow-lg hover:shadow-cyan-500/5",
    "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400 focus-visible:ring-offset-2 focus-visible:ring-offset-background",
    selected
      ? "border-cyan-500 bg-cyan-500/10 shadow-md shadow-cyan-500/10"
      : "border-border",
    pending && "pointer-events-none",
    className,
  );

  const body = (
    <>
      <span className="relative flex aspect-[4/5] w-full items-center justify-center rounded-xl bg-gradient-to-b from-surface/80 to-background/30 p-2">
        {pending ? (
          <span className="absolute inset-0 z-20 flex items-center justify-center rounded-xl bg-background/70 p-3 backdrop-blur-sm">
            <DesignRoutePendingLabel />
          </span>
        ) : null}

        <span className="relative flex h-full w-full items-center justify-center transition-transform duration-300 group-hover:scale-[1.03]">
          <PickerPhone
            model={model}
            className="h-full w-auto max-w-full drop-shadow-[0_8px_10px_rgba(0,0,0,0.2)]"
          />
        </span>

        {/* Centered model name */}
        <span className="pointer-events-none absolute inset-0 z-10 flex items-center justify-center px-2">
          <span
            className={cn(
              "flex max-w-[90%] min-w-0 flex-col items-center justify-center",
              "rounded-xl border border-white/15",
              "bg-black/55 px-3 py-2.5",
              "shadow-[0_4px_20px_rgba(0,0,0,0.2)]",
              "backdrop-blur-md",
              "transition-all duration-300",
              "group-hover:border-cyan-400/40",
              "group-hover:bg-black/65",
              "group-hover:shadow-[0_4px_24px_rgba(6,182,212,0.16)]",
            )}
          >
            {caption ? (
              <span className="mb-1 max-w-full truncate text-[8px] font-semibold tracking-[0.18em] text-cyan-300/90">
                {caption}
              </span>
            ) : null}

            <span className="w-full truncate text-center text-base font-black leading-tight text-white sm:text-lg">
              {plate.lead} {plate.rest}
            </span>
          </span>
        </span>

        {selected ? (
          <span className="absolute start-2 top-2 z-20 flex h-6 w-6 items-center justify-center rounded-full bg-cyan-500 text-black shadow-md">
            <Check size={14} strokeWidth={3} aria-hidden />
          </span>
        ) : null}

        {badge ? (
          <span className="absolute end-2 top-2 z-20 max-w-[75%] truncate rounded-full border border-cyan-500/20 bg-cyan-500/10 px-2 py-1 text-[9px] font-bold text-cyan-500 backdrop-blur-sm">
            {badge}
          </span>
        ) : null}
      </span>
    </>
  );

  if (href) {
    return (
      <Link
        href={href}
        aria-busy={pending}
        onClick={onClick}
        className={shell}
        {...(routeLoader ? designRouteLoaderProps : {})}
      >
        {body}
      </Link>
    );
  }

  return (
    <button
      type="button"
      aria-pressed={selected}
      aria-busy={pending}
      onClick={onClick}
      className={shell}
    >
      {body}
    </button>
  );
}

export function PickerPhoneWell({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <span className={cn("inline-flex items-center justify-center", className)}>
      {children}
    </span>
  );
}

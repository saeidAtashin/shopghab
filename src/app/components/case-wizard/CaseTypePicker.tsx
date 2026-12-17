"use client";

import Link from "next/link";
import { formatToman } from "@/lib/shop/format";
import {
  caseQuote,
  getModelBySlug,
  SELECTABLE_CASE_TYPE_SLUG,
  buildCustomDesignPath,
} from "@/lib/cases/brands.static";
import type { CaseType } from "@/lib/cases/types";
import DockableAction from "@/app/components/ui/DockableAction";
import PhoneMockupPreview from "./PhoneMockupPreview";
import { designRouteLoaderProps } from "@/lib/route-navigation";

type Props = {
  brandSlug: string;
  modelSlug: string;
  caseTypes: CaseType[];
  selectedSlug?: string;
  onSelect?: (slug: string) => void;
  showDesignLink?: boolean;
  variant?: "full" | "compact";
};

export default function CaseTypePicker({
  brandSlug,
  modelSlug,
  caseTypes,
  showDesignLink = true,
  variant = "full",
}: Props) {
  const model = getModelBySlug(brandSlug, modelSlug);
  const selectedCase =
    caseTypes.find((c) => c.slug === SELECTABLE_CASE_TYPE_SLUG) ?? caseTypes[0];
  const quote = caseQuote(brandSlug);
  const compact = variant === "compact";

  const caseList = (
    <div className="space-y-3">
      <div className="rounded-2xl border border-border bg-card/60 p-4 text-right">
        <p className="font-bold text-foreground">{selectedCase?.name ?? "قاب دو بعدی دورژله‌ای"}</p>
        <p className="mt-1 text-sm leading-7 text-muted">
          {selectedCase?.description ?? "دور قاب ژله‌ای است و جنس دیگری برای انتخاب وجود ندارد."}
        </p>
        <p className="mt-3 flex flex-wrap items-baseline gap-3">
          <span className="text-sm text-muted line-through">{formatToman(quote.listPrice)}</span>
          <span className="text-sm font-semibold text-cyan-400">{formatToman(quote.salePrice)}</span>
        </p>
      </div>

      {showDesignLink ? (
        <DockableAction className="mt-4">
          <Link
            href={buildCustomDesignPath(brandSlug, modelSlug)}
            {...designRouteLoaderProps}
            className="flex w-full items-center justify-center rounded-xl bg-cyan-500 py-3.5 text-sm font-bold text-black transition hover:bg-cyan-400"
          >
            شروع طراحی
          </Link>
        </DockableAction>
      ) : null}
    </div>
  );

  if (compact) {
    return caseList;
  }

  return (
    <div className="grid gap-8 lg:grid-cols-2">
      <div className="flex items-center justify-center rounded-2xl border border-border bg-card/40 p-8">
        <PhoneMockupPreview
          model={model}
          caseColor={selectedCase?.color}
          caseMaterial={selectedCase?.material}
        />
      </div>
      {caseList}
    </div>
  );
}

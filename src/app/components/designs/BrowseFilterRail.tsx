"use client";

import { ChevronDown, LayoutGrid } from "lucide-react";
import { useState } from "react";

import BrowseLink from "@/app/components/designs/BrowseLink";
import {
  colorSwatch,
  filterToneHex,
  swatchLoaderAccent,
} from "@/app/components/designs/browse-visuals";
import type { BrowseFilterGroup, BrowseShell } from "@/lib/catalog/browse";
import { cn } from "@/lib/utils";

const COLLAPSED_BY_DEFAULT = new Set([
  "visual-styles",
  "image-types",
  "mood",
  "language",
]);

type Props = {
  shell: BrowseShell;
  selectedAttrs: string[];
  opened: Record<string, boolean | undefined>;
  onToggle: (id: string, open: boolean) => void;
  hrefForAttr: (id: string) => string;
  allHref: string;
  allActive?: boolean;
  activeSlug?: string;
  activeRootSlug?: string;
  subs?: string[];
  clearHref?: string;
};

export default function BrowseFilterRail({
  shell,
  selectedAttrs,
  opened,
  onToggle,
  hrefForAttr,
  allHref,
  allActive = false,
  activeSlug = "",
  activeRootSlug,
  subs = [],
  clearHref,
}: Props) {
  const [categoriesOpen, setCategoriesOpen] = useState(true);

  return (
    <div className="space-y-3">
      <section className="rounded-2xl border border-border bg-card">
        <button
          type="button"
          className="flex w-full items-center justify-between px-4 py-3 text-sm font-black text-foreground"
          aria-expanded={categoriesOpen}
          onClick={() => setCategoriesOpen((value) => !value)}
        >
          دسته‌بندی‌ها
          <ChevronDown
            className={cn("h-4 w-4 transition", categoriesOpen && "rotate-180")}
            aria-hidden
          />
        </button>
        {categoriesOpen ? (
          <ul className="space-y-1 px-2 pb-3">
            <li>
              <BrowseLink
                href={allHref}
                showLoader
                aria-current={allActive ? "page" : undefined}
                className={cn(
                  "flex items-center gap-2 rounded-xl px-3 py-2 text-sm font-bold",
                  allActive
                    ? "bg-surface text-foreground"
                    : "text-foreground hover:bg-surface",
                )}
              >
                <LayoutGrid className="h-4 w-4 text-[#C4C0FF]" aria-hidden />
                همه دسته‌بندی‌ها
              </BrowseLink>
            </li>
            {shell.categories.map((category) => {
              const rootActive = category.slug === activeSlug;
              const expanded =
                category.slug === activeRootSlug && category.children.length > 0;
              return (
                <li key={category.slug}>
                  <BrowseLink
                    href={category.href}
                    showLoader
                    aria-current={rootActive ? "page" : undefined}
                    className={cn(
                      "block rounded-xl px-3 py-2 text-sm transition",
                      rootActive
                        ? "bg-[#5145FF]/15 font-bold text-foreground"
                        : "text-foreground hover:bg-surface",
                    )}
                  >
                    {category.name}
                  </BrowseLink>
                  {expanded ? (
                    <ul className="mt-1 space-y-1 ps-3">
                      {category.children.map((child) => {
                        const childActive =
                          child.slug === activeSlug || subs.includes(child.slug);
                        return (
                          <li key={child.slug}>
                            <BrowseLink
                              href={child.href}
                              showLoader
                              aria-current={childActive ? "page" : undefined}
                              className={cn(
                                "block rounded-xl px-3 py-2 text-sm transition",
                                childActive
                                  ? "bg-[#5145FF]/15 font-bold text-foreground"
                                  : "text-muted hover:bg-surface hover:text-foreground",
                              )}
                            >
                              {child.name}
                            </BrowseLink>
                          </li>
                        );
                      })}
                    </ul>
                  ) : null}
                </li>
              );
            })}
          </ul>
        ) : null}
      </section>

      {clearHref ? (
        <BrowseLink
          href={clearHref}
          className="inline-flex min-h-11 items-center px-1 text-sm font-semibold text-[#C4C0FF]"
        >
          پاک کردن فیلترها
        </BrowseLink>
      ) : null}

      {shell.groups.map((group) => (
        <AttributeGroup
          key={group.id}
          group={group}
          selectedAttrs={selectedAttrs}
          open={opened[group.id] ?? !COLLAPSED_BY_DEFAULT.has(group.slug)}
          onToggle={onToggle}
          hrefForAttr={hrefForAttr}
        />
      ))}
    </div>
  );
}

function AttributeGroup({
  group,
  selectedAttrs,
  open,
  onToggle,
  hrefForAttr,
}: {
  group: BrowseFilterGroup;
  selectedAttrs: string[];
  open: boolean;
  onToggle: (id: string, open: boolean) => void;
  hrefForAttr: (id: string) => string;
}) {
  const isColors = group.slug === "colors";
  return (
    <section className="rounded-2xl border border-border bg-card">
      <button
        type="button"
        className="flex w-full items-center justify-between px-4 py-3 text-sm font-black text-foreground"
        aria-expanded={open}
        onClick={() => onToggle(group.id, !open)}
      >
        {isColors ? "فیلتر رنگ" : group.label}
        <ChevronDown
          className={cn("h-4 w-4 transition", open && "rotate-180")}
          aria-hidden
        />
      </button>
      {open ? (
        <ul className={cn("px-3 pb-3", isColors ? "flex flex-wrap gap-2" : "space-y-1")}>
          {group.options.map((option) => {
            const active = selectedAttrs.includes(option.id);
            const href = hrefForAttr(option.id);
            const swatch = isColors ? colorSwatch(option.label) : null;
            if (isColors) {
              return (
                <li key={option.id}>
                  <BrowseLink
                    href={href}
                    showLoader
                    loaderAccent={swatchLoaderAccent(option.label)}
                    aria-label={option.label}
                    title={option.label}
                    aria-current={active ? "true" : undefined}
                    className={cn(
                      "inline-flex h-7 w-7 items-center justify-center rounded-full border",
                      active
                        ? "border-[#5145FF] ring-2 ring-[#5145FF]/40"
                        : "border-white/15",
                    )}
                  >
                    {typeof swatch === "string" ? (
                      <span
                        className="h-5 w-5 rounded-full"
                        style={{ backgroundColor: swatch }}
                      />
                    ) : (
                      <span className="text-[10px] text-muted">
                        {option.label.slice(0, 1)}
                      </span>
                    )}
                  </BrowseLink>
                </li>
              );
            }
            return (
              <li key={option.id}>
                <BrowseLink
                  href={href}
                  showLoader
                  loaderAccent={filterToneHex(group.slug)}
                  aria-current={active ? "true" : undefined}
                  className={cn(
                    "inline-flex w-full items-center gap-2 rounded-xl px-3 py-2 text-sm transition",
                    active
                      ? "bg-[#5145FF]/15 text-foreground"
                      : "text-muted hover:bg-surface hover:text-foreground",
                  )}
                >
                  {option.label}
                </BrowseLink>
              </li>
            );
          })}
        </ul>
      ) : null}
    </section>
  );
}

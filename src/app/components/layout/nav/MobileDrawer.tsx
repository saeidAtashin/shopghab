"use client";

import { useEffect, useId, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";

import { ChevronDown, X, Menu, ArrowLeft } from "lucide-react";

import SiteLogo from "@/app/components/ui/SiteLogo";

import { navbarNavItems } from "@/lib/site-nav";
import { cn } from "@/lib/utils";

import { isNavActive } from "./is-nav-active";
import NavActions from "./NavActions";
import NavSearch from "./NavSearch";
import { navItemIcon } from "./nav-icons";
import { ICON_SIZE, iconButtonClass } from "./nav-styles";

// --------------------------------------------------
// Types & Constants
// --------------------------------------------------

type MobileDrawerProps = {
  open: boolean;
  onClose: () => void;
};

const FOCUSABLE_SELECTOR = [
  "a[href]",
  "button:not([disabled])",
  "input:not([disabled])",
  "select:not([disabled])",
  "textarea:not([disabled])",
  '[tabindex]:not([tabindex="-1"])',
].join(",");

const ACTIVE_LINK_CLASS = "bg-[#5145FF]/10 text-[#C4C0FF]";

const DEFAULT_LINK_CLASS =
  "text-foreground hover:bg-white/[0.045] hover:text-[#C4C0FF]";

const SUB_LINK_CLASS =
  "flex min-h-10 items-center rounded-lg px-3 py-2 text-sm transition-colors duration-200";

// --------------------------------------------------
// Mobile Drawer
// --------------------------------------------------

export default function MobileDrawer({ open, onClose }: MobileDrawerProps) {
  const pathname = usePathname();

  const dialogRef = useRef<HTMLDivElement>(null);

  const generatedId = useId();

  const [sectionOpen, setSectionOpen] = useState<string | null>(null);
  const [brandOpen, setBrandOpen] = useState<string | null>(null);

  // Keep the latest callback without restarting the focus effect.

  // ----------------------------------------------
  // IDs
  // ----------------------------------------------

  function getSectionId(index: number) {
    return `${generatedId}-section-${index}`;
  }

  function getBrandId(sectionIndex: number, brandIndex: number) {
    return `${generatedId}-brand-${sectionIndex}-${brandIndex}`;
  }

  // ----------------------------------------------
  // Close & Navigation
  // ----------------------------------------------

  function handleClose() {
    setSectionOpen(null);
    setBrandOpen(null);
    onClose();
  }

  function handleNavigate() {
    handleClose();
  }

  function toggleSection(href: string) {
    setSectionOpen((current) => (current === href ? null : href));
    setBrandOpen(null);
  }

  function toggleBrand(href: string) {
    setBrandOpen((current) => (current === href ? null : href));
  }

  // ----------------------------------------------
  // Focus Management & Keyboard
  // ----------------------------------------------

  useEffect(() => {
    if (!open) return;

    const dialog = dialogRef.current;

    const previouslyFocused =
      document.activeElement instanceof HTMLElement
        ? document.activeElement
        : null;

    const previousBodyOverflow = document.body.style.overflow;

    document.body.style.overflow = "hidden";

    function getFocusableElements(): HTMLElement[] {
      if (!dialog) return [];

      return Array.from(
        dialog.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR),
      ).filter(
        (element) =>
          !element.hasAttribute("disabled") &&
          !element.closest("[inert]") &&
          element.getAttribute("aria-hidden") !== "true" &&
          element.getClientRects().length > 0,
      );
    }

    // Focus the first available control.
    const firstFocusable = getFocusableElements()[0];

    if (firstFocusable) {
      firstFocusable.focus();
    } else {
      dialog?.focus();
    }

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        event.preventDefault();
        onClose();
        return;
      }

      if (event.key !== "Tab") return;

      const focusableElements = getFocusableElements();

      if (focusableElements.length === 0) {
        event.preventDefault();
        dialog?.focus();
        return;
      }

      const first = focusableElements[0];
      const last = focusableElements[focusableElements.length - 1];

      const activeElement = document.activeElement;

      if (event.shiftKey) {
        if (activeElement === first || !dialog?.contains(activeElement)) {
          event.preventDefault();
          last.focus();
        }
      } else {
        if (activeElement === last || !dialog?.contains(activeElement)) {
          event.preventDefault();
          first.focus();
        }
      }
    }

    document.addEventListener("keydown", handleKeyDown);

    return () => {
      document.removeEventListener("keydown", handleKeyDown);

      document.body.style.overflow = previousBodyOverflow;

      if (previouslyFocused?.isConnected) {
        previouslyFocused.focus();
      }
    };
  }, [open]);

  // ----------------------------------------------
  // Reset Submenus When Drawer Closes
  // ----------------------------------------------

  // ----------------------------------------------
  // Render
  // ----------------------------------------------

  return (
    <div
      dir="rtl"
      aria-hidden={!open}
      inert={!open}
      className={cn(
        "fixed inset-0 z-[60] transition-[opacity,visibility] duration-300 ease-out motion-reduce:transition-none",
        open
          ? "visible opacity-100"
          : "invisible pointer-events-none opacity-0",
      )}
    >
      {/* ---------------------------------- */}
      {/* Backdrop */}
      {/* ---------------------------------- */}

      <button
        type="button"
        tabIndex={-1}
        aria-label="بستن منوی موبایل"
        onClick={handleClose}
        className={cn(
          "absolute inset-0 cursor-default bg-black/55 backdrop-blur-[5px] transition-opacity duration-300",
          open ? "opacity-100" : "opacity-0",
        )}
      />

      {/* ---------------------------------- */}
      {/* Drawer */}
      {/* ---------------------------------- */}

      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-label="منوی اصلی موبایل"
        tabIndex={-1}
        className={cn(
          "site-chrome absolute right-0 top-0 flex h-full w-[min(22rem,calc(100vw-2rem))] flex-col overflow-hidden border-l border-border bg-background shadow-2xl shadow-black/30",
          "transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none",
          open ? "translate-x-0" : "translate-x-full",
        )}
      >
        {/* Background Pattern */}

        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 opacity-[0.045] [background-image:linear-gradient(to_right,#80808020_1px,transparent_1px),linear-gradient(to_bottom,#80808020_1px,transparent_1px)] [background-size:22px_22px]"
        />

        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-32 top-20 h-64 w-64 rounded-full bg-[#5145FF]/[0.07] blur-[90px]"
        />

        {/* Drawer Content */}

        <div className="relative z-10 flex min-h-0 flex-1 flex-col">
          {/* -------------------------------- */}
          {/* Header */}
          {/* -------------------------------- */}

          <header className="flex shrink-0 items-center justify-between border-b border-border px-5 py-5 sm:px-7">
            <SiteLogo onClick={handleNavigate} className="flex-row-reverse" />

            <button
              type="button"
              onClick={handleClose}
              data-route-loader-ignore="true"
              aria-label="بستن منو"
              title="بستن"
              className={cn(
                iconButtonClass,
                "flex h-10 w-10 items-center justify-center rounded-xl border border-border bg-card/60 text-muted transition-all duration-200 hover:border-red-500/25 hover:bg-red-500/10 hover:text-red-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400",
              )}
            >
              <X size={ICON_SIZE} aria-hidden="true" />
            </button>
          </header>

          {/* -------------------------------- */}
          {/* Search & Navigation */}
          {/* -------------------------------- */}

          <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 py-6 sm:px-7">
            <NavSearch className="mb-6" onNavigate={handleNavigate} />

            <div className="mb-4 flex items-center justify-between">
              <p className="text-[11px] font-bold tracking-wide text-muted">
                منوی اصلی
              </p>

              <span className="h-px flex-1 bg-border/70 mr-3" />
            </div>

            <nav aria-label="منوی اصلی موبایل" className="flex flex-col gap-1">
              {navbarNavItems.map((item, index) => {
                const active = isNavActive(pathname, item.href);
                const Icon = navItemIcon(item.href);

                const sectionId = getSectionId(index);
                const expanded = sectionOpen === item.href;

                return (
                  <div key={`${item.title}-${item.href}`} className="min-w-0">
                    {/* Top Level Item */}

                    {item.children ? (
                      <>
                        <div
                          className={cn(
                            "flex min-h-12 items-center justify-between gap-2 rounded-xl px-2 transition-colors duration-200",
                            active && "bg-[#5145FF]/[0.07]",
                          )}
                        >
                          <Link
                            href={item.href}
                            onClick={handleNavigate}
                            aria-current={active ? "page" : undefined}
                            className={cn(
                              "flex min-h-11 min-w-0 flex-1 items-center gap-3 rounded-lg px-2 text-base font-bold transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-cyan-400",
                              active ? "text-[#C4C0FF]" : DEFAULT_LINK_CLASS,
                            )}
                          >
                            {Icon && (
                              <Icon
                                size={ICON_SIZE}
                                aria-hidden="true"
                                className={cn(
                                  "shrink-0",
                                  active ? "text-[#A7A0FF]" : "text-muted",
                                )}
                              />
                            )}

                            <span className="truncate">{item.title}</span>
                          </Link>

                          <button
                            type="button"
                            data-route-loader-ignore="true"
                            aria-expanded={expanded}
                            aria-controls={sectionId}
                            aria-label={
                              expanded
                                ? `بستن زیرمنوی ${item.title}`
                                : `باز کردن زیرمنوی ${item.title}`
                            }
                            onClick={() => toggleSection(item.href)}
                            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg text-muted transition-colors hover:bg-white/[0.05] hover:text-[#C4C0FF] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400"
                          >
                            <ChevronDown
                              size={ICON_SIZE}
                              aria-hidden="true"
                              className={cn(
                                "transition-transform duration-300",
                                expanded && "rotate-180 text-cyan-400",
                              )}
                            />
                          </button>
                        </div>

                        {/* First Level Submenu */}

                        <div
                          id={sectionId}
                          aria-hidden={!expanded}
                          inert={!expanded}
                          className={cn(
                            "grid transition-[grid-template-rows,opacity] duration-300 ease-in-out motion-reduce:transition-none",
                            expanded
                              ? "grid-rows-[1fr] opacity-100"
                              : "grid-rows-[0fr] opacity-0",
                          )}
                        >
                          <div className="min-h-0 overflow-hidden">
                            <div className="me-4 flex flex-col gap-1 border-e border-[#5145FF]/25 py-2 pe-4">
                              {item.children.map((sub, subIndex) => {
                                const subActive = isNavActive(
                                  pathname,
                                  sub.href,
                                );

                                const hasChildren = Boolean(sub.children);

                                const subExpanded = brandOpen === sub.href;

                                const brandId = getBrandId(index, subIndex);

                                return (
                                  <div key={sub.href}>
                                    {hasChildren ? (
                                      <>
                                        {/* Brand Row */}

                                        <div className="flex min-h-10 items-center justify-between gap-2 rounded-lg">
                                          <Link
                                            href={sub.href}
                                            onClick={handleNavigate}
                                            aria-current={
                                              subActive ? "page" : undefined
                                            }
                                            className={cn(
                                              "flex min-h-10 min-w-0 flex-1 items-center rounded-lg px-3 text-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400",
                                              subActive
                                                ? ACTIVE_LINK_CLASS
                                                : "text-muted hover:bg-white/[0.04] hover:text-[#C4C0FF]",
                                            )}
                                          >
                                            <span className="truncate">
                                              {sub.title}
                                            </span>
                                          </Link>

                                          <button
                                            type="button"
                                            data-route-loader-ignore="true"
                                            aria-expanded={subExpanded}
                                            aria-controls={brandId}
                                            aria-label={
                                              subExpanded
                                                ? `بستن سری‌های ${sub.title}`
                                                : `نمایش سری‌های ${sub.title}`
                                            }
                                            onClick={() =>
                                              toggleBrand(sub.href)
                                            }
                                            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-muted transition-colors hover:bg-white/[0.05] hover:text-cyan-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400"
                                          >
                                            <ChevronDown
                                              size={ICON_SIZE}
                                              aria-hidden="true"
                                              className={cn(
                                                "transition-transform duration-300",
                                                subExpanded &&
                                                  "rotate-180 text-cyan-400",
                                              )}
                                            />
                                          </button>
                                        </div>

                                        {/* Brand Series */}

                                        <div
                                          id={brandId}
                                          aria-hidden={!subExpanded}
                                          inert={!subExpanded}
                                          className={cn(
                                            "grid transition-[grid-template-rows,opacity] duration-300 ease-in-out motion-reduce:transition-none",
                                            subExpanded
                                              ? "grid-rows-[1fr] opacity-100"
                                              : "grid-rows-[0fr] opacity-0",
                                          )}
                                        >
                                          <div className="min-h-0 overflow-hidden">
                                            <div className="me-3 mt-1 flex flex-col gap-1 border-e border-border py-1 pe-3">
                                              {sub.children?.map((series) => {
                                                const seriesActive =
                                                  isNavActive(
                                                    pathname,
                                                    series.href,
                                                  );

                                                return (
                                                  <Link
                                                    key={series.href}
                                                    href={series.href}
                                                    onClick={handleNavigate}
                                                    aria-current={
                                                      seriesActive
                                                        ? "page"
                                                        : undefined
                                                    }
                                                    className={cn(
                                                      SUB_LINK_CLASS,
                                                      "text-xs sm:text-sm",
                                                      seriesActive
                                                        ? ACTIVE_LINK_CLASS
                                                        : "text-muted hover:bg-white/[0.04] hover:text-[#C4C0FF]",
                                                    )}
                                                  >
                                                    {series.title}
                                                  </Link>
                                                );
                                              })}
                                            </div>
                                          </div>
                                        </div>
                                      </>
                                    ) : (
                                      <Link
                                        href={sub.href}
                                        onClick={handleNavigate}
                                        aria-current={
                                          subActive ? "page" : undefined
                                        }
                                        className={cn(
                                          SUB_LINK_CLASS,
                                          "text-sm",
                                          subActive
                                            ? ACTIVE_LINK_CLASS
                                            : "text-muted hover:bg-white/[0.04] hover:text-[#C4C0FF]",
                                        )}
                                      >
                                        {sub.title}
                                      </Link>
                                    )}
                                  </div>
                                );
                              })}
                            </div>
                          </div>
                        </div>
                      </>
                    ) : (
                      /* Simple Navigation Link */

                      <Link
                        href={item.href}
                        onClick={handleNavigate}
                        aria-current={active ? "page" : undefined}
                        className={cn(
                          "flex min-h-12 items-center gap-3 rounded-xl px-4 text-base font-bold transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-cyan-400",
                          active ? ACTIVE_LINK_CLASS : DEFAULT_LINK_CLASS,
                        )}
                      >
                        {Icon && (
                          <Icon
                            size={ICON_SIZE}
                            aria-hidden="true"
                            className={cn(
                              "shrink-0",
                              active ? "text-[#A7A0FF]" : "text-muted",
                            )}
                          />
                        )}

                        <span className="truncate">{item.title}</span>

                        {active && (
                          <span className="mr-auto flex h-1.5 w-1.5 shrink-0 rounded-full bg-cyan-400" />
                        )}
                      </Link>
                    )}
                  </div>
                );
              })}
            </nav>

            {/* Navigation Hint */}

            <div className="mt-7 flex items-center gap-2 rounded-xl border border-border/70 bg-card/30 px-3 py-3">
              <Menu className="h-4 w-4 shrink-0 text-cyan-400" />

              <p className="text-[11px] leading-6 text-muted">
                برای مشاهده گزینه‌های بیشتر، زیرمنوها را باز کن.
              </p>
            </div>
          </div>

          {/* -------------------------------- */}
          {/* Footer Actions */}
          {/* -------------------------------- */}

          <footer className="relative shrink-0 border-t border-border bg-background/95 px-5 py-5 backdrop-blur-xl sm:px-7">
            <NavActions layout="drawer" onNavigate={handleNavigate} />
          </footer>
        </div>
      </div>
    </div>
  );
}

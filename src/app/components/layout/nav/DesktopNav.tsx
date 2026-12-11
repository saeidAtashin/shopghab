"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ChevronDown } from "lucide-react";
import { useEffect, useId, useRef, useState } from "react";

import {
  desktopNavItems,
  type SiteNavBranch,
  type SiteNavItem,
} from "@/lib/site-nav";
import { cn } from "@/lib/utils";

import { isNavActive } from "./is-nav-active";
import { NavItemIcon } from "./nav-icons";
import { ICON_SIZE } from "./nav-styles";

const menuItemClass =
  "flex w-full items-center rounded-xl px-4 py-3 text-sm font-medium text-foreground transition-colors hover:bg-surface hover:text-[#C4C0FF] focus-visible:bg-surface focus-visible:outline-none";

function LeafLink({
  href,
  title,
  active,
}: {
  href: string;
  title: string;
  active: boolean;
}) {
  return (
    <Link
      href={href}
      aria-current={active ? "page" : undefined}
      className={cn(
        "relative inline-flex h-10 shrink-0 items-center gap-2 whitespace-nowrap rounded-xl px-3 text-[13px] font-bold transition-all duration-200 2xl:px-3.5",
        active
          ? "bg-[#5145FF]/15 text-[#DCD9FF] shadow-[inset_0_0_0_1px_rgba(110,98,255,0.18)]"
          : "text-white/75 hover:bg-white/[0.06] hover:text-white",
      )}
    >
      <NavItemIcon
        href={href}
        size={ICON_SIZE}
        className={active ? "text-[#BDB7FF]" : "text-white/55"}
        aria-hidden="true"
      />

      <span>{title}</span>

      {active ? (
        <span className="absolute inset-x-3 bottom-0 h-0.5 rounded-full bg-[#766BFF]" />
      ) : null}
    </Link>
  );
}

function BrandFlyout({ sub }: { sub: SiteNavBranch }) {
  return (
    <div className="group/brand relative">
      <Link
        href={sub.href}
        className={cn(menuItemClass, "justify-between gap-3")}
      >
        <span>{sub.title}</span>
        <ChevronDown
          size={ICON_SIZE}
          className="rotate-90 text-muted transition-colors group-hover/brand:text-[#C4C0FF]"
          aria-hidden="true"
        />
      </Link>

      <div
        className={cn(
          "invisible absolute end-full top-0 z-30 w-56 pe-2 opacity-0 transition-all duration-200",
          "group-hover/brand:visible group-hover/brand:opacity-100",
          "group-focus-within/brand:visible group-focus-within/brand:opacity-100",
        )}
      >
        <div className="rounded-2xl border border-border bg-card/95 p-2 shadow-[0_20px_60px_rgba(0,0,0,0.4)] backdrop-blur-xl">
          {sub.children?.map((series) => (
            <Link
              key={series.href}
              href={series.href}
              className={menuItemClass}
            >
              {series.title}
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
}

function DesktopMenuItem({
  item,
  pathname,
}: {
  item: SiteNavItem;
  pathname: string;
}) {
  const [pinned, setPinned] = useState(false);
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);

  const rootRef = useRef<HTMLDivElement>(null);
  const menuId = useId();

  const open = pinned || hovered || focused;

  const active =
    item.title === "دسته‌بندی‌ها"
      ? pathname.startsWith("/designs/category")
      : item.title === "طرح‌ها"
        ? pathname === "/designs" ||
          (pathname.startsWith("/designs/") &&
            !pathname.startsWith("/designs/category"))
        : isNavActive(pathname, item.href);

  useEffect(() => {
    if (!open) return;

    const closeMenu = () => {
      setPinned(false);
      setHovered(false);
      setFocused(false);
    };

    const handlePointerDown = (event: PointerEvent) => {
      const target = event.target;

      if (target instanceof Node && !rootRef.current?.contains(target)) {
        closeMenu();
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        closeMenu();
      }
    };

    document.addEventListener("pointerdown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);

    return () => {
      document.removeEventListener("pointerdown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [open]);

  if (!item.children) {
    return <LeafLink href={item.href} title={item.title} active={active} />;
  }

  return (
    <div
      ref={rootRef}
      className="relative flex h-10 shrink-0 items-center"
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      onFocusCapture={() => setFocused(true)}
      onBlurCapture={(event) => {
        const nextTarget = event.relatedTarget;

        if (
          !(nextTarget instanceof Node) ||
          !rootRef.current?.contains(nextTarget)
        ) {
          setFocused(false);
        }
      }}
    >
      <div
        className={cn(
          "flex h-10 items-center gap-0.5 rounded-xl px-2 transition-colors",
          active || open ? "bg-white/[0.06]" : "hover:bg-white/[0.04]",
        )}
      >
        <Link
          href={item.href}
          aria-current={active ? "page" : undefined}
          className={cn(
            "inline-flex h-full items-center gap-2 whitespace-nowrap px-1 text-[13px] font-bold transition-colors",
            active || open
              ? "text-[#DCD9FF]"
              : "text-white/75 hover:text-white",
          )}
        >
          <NavItemIcon
            href={item.href}
            size={ICON_SIZE}
            className={active || open ? "text-[#BDB7FF]" : "text-white/55"}
            aria-hidden="true"
          />

          {item.title}
        </Link>

        <button
          type="button"
          aria-expanded={open}
          aria-controls={menuId}
          aria-haspopup="true"
          aria-label={`${item.title}، نمایش زیرمنو`}
          className={cn(
            "inline-flex h-8 w-7 items-center justify-center rounded-lg text-white/55 transition-all hover:bg-white/[0.08] hover:text-white",
            open && "text-[#C4C0FF]",
          )}
          onClick={() => setPinned((value) => !value)}
        >
          <ChevronDown
            size={ICON_SIZE}
            className={cn(
              "transition-transform duration-200",
              open && "rotate-180",
            )}
            aria-hidden="true"
          />
        </button>
      </div>

      <div
        id={menuId}
        aria-hidden={!open}
        className={cn(
          "absolute start-0 top-full z-40 w-60 pt-3 transition-all duration-200",
          open
            ? "visible translate-y-0 opacity-100"
            : "invisible translate-y-2 opacity-0",
        )}
      >
        <div className="rounded-2xl border border-border bg-card/95 p-2 shadow-[0_24px_70px_rgba(0,0,0,0.45)] backdrop-blur-xl">
          <div className="mb-2 border-b border-border px-3 pb-2 pt-1">
            <p className="text-[11px] font-medium text-muted">
              مشاهده {item.title}
            </p>
          </div>

          {item.children.map((sub) =>
            sub.children ? (
              <BrandFlyout key={sub.href} sub={sub} />
            ) : (
              <Link key={sub.href} href={sub.href} className={menuItemClass}>
                {sub.title}
              </Link>
            ),
          )}
        </div>
      </div>
    </div>
  );
}

export default function DesktopNav() {
  const pathname = usePathname();

  return (
    <nav
      aria-label="منوی اصلی"
      dir="rtl"
      className="flex min-w-0 items-center gap-1 rounded-2xl border border-white/[0.07] bg-white/[0.025] p-1"
    >
      {desktopNavItems.map((item) => (
        <DesktopMenuItem
          key={`${pathname}-${item.title}-${item.href}`}
          item={item}
          pathname={pathname}
        />
      ))}
    </nav>
  );
}

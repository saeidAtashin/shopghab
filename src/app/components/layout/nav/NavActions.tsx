"use client";

import Link from "next/link";
import { LayoutDashboard, LogOut, ShoppingCart, UserRound } from "lucide-react";

import { useAuth } from "@/app/context/AuthContext";
import { useShopCart } from "@/app/context/ShopCartContext";
import CartNavLink from "@/app/components/shop/CartNavLink";
import ThemeToggle from "@/app/components/ui/ThemeToggle";

import { ICON_SIZE } from "./nav-styles";

type NavActionsProps = {
  layout: "bar" | "drawer";
  onNavigate?: () => void;
};

const desktopIconButton =
  "inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-white/10 bg-white/[0.04] text-white/75 transition-all duration-200 hover:border-[#766BFF]/50 hover:bg-[#5145FF]/10 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#766BFF]";

const desktopSecondaryButton =
  "inline-flex h-10 shrink-0 items-center justify-center gap-2 rounded-xl border border-white/10 bg-white/[0.04] px-3.5 text-[13px] font-bold text-white/85 transition-all duration-200 hover:border-[#766BFF]/50 hover:bg-white/[0.08] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#766BFF]";

export default function NavActions({ layout, onNavigate }: NavActionsProps) {
  const { user, logout } = useAuth();
  const { itemCount, cartBounce } = useShopCart();

  const panelHref = user?.role === "admin" ? "/admin" : "/dashboard";
  const panelLabel = user?.role === "admin" ? "مدیریت فروشگاه" : "حساب کاربری";

  if (layout === "drawer") {
    return (
      <div className="flex flex-col gap-3">
        <div className="flex flex-row-reverse items-center justify-between gap-3">
          <span className="text-sm font-semibold text-muted">تم</span>
          <ThemeToggle menuPlacement="top" menuAlign="end" />
        </div>

        <Link
          href="/cart"
          data-shop-cart-target
          onClick={onNavigate}
          className="flex w-full items-center justify-center gap-2 rounded-xl border border-border bg-card py-3.5 text-sm font-bold text-foreground transition-all hover:border-[#5145FF]/60 touch-manipulation"
        >
          <ShoppingCart
            size={ICON_SIZE}
            className="text-[#C4C0FF]"
            aria-hidden="true"
          />
          سبد خرید
          {itemCount > 0 ? (
            <span className="inline-flex h-6 min-w-6 items-center justify-center rounded-full bg-[#5145FF] px-1 text-xs text-white">
              {itemCount.toLocaleString("fa-IR")}
            </span>
          ) : null}
        </Link>

        {!user ? (
          <Link
            href="/login"
            onClick={onNavigate}
            className="w-full rounded-xl bg-[#5145FF] py-3.5 text-center text-sm font-bold text-white shadow-lg shadow-[#5145FF]/25 touch-manipulation"
          >
            ورود / ثبت‌نام
          </Link>
        ) : (
          <>
            <Link
              href={panelHref}
              onClick={onNavigate}
              className="flex w-full items-center justify-center gap-2 rounded-xl border border-border bg-card py-3.5 text-sm font-bold text-foreground transition-all hover:border-[#5145FF]/60 touch-manipulation"
            >
              <LayoutDashboard
                size={ICON_SIZE}
                className="text-[#C4C0FF]"
                aria-hidden="true"
              />
              پنل کاربری
            </Link>

            <button
              type="button"
              onClick={() => {
                onNavigate?.();
                logout();
              }}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-red-500/10 py-3.5 text-sm font-bold text-red-400 transition-colors hover:bg-red-500/20 touch-manipulation"
            >
              <LogOut size={ICON_SIZE} aria-hidden="true" />
              خروج
            </button>
          </>
        )}
      </div>
    );
  }

  return (
    <div dir="rtl" className="flex shrink-0 items-center gap-2">
      <div className="flex items-center gap-2">
        <ThemeToggle />

        {!user ? (
          <Link
            href="/login"
            className="inline-flex h-10 shrink-0 items-center justify-center gap-2 rounded-xl bg-gradient-to-l from-[#5145FF] to-[#695CFF] px-4 text-[13px] font-extrabold text-white shadow-[0_5px_18px_rgba(81,69,255,0.25)] transition-all duration-200 hover:-translate-y-0.5 hover:shadow-[0_8px_24px_rgba(81,69,255,0.35)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#A49CFF] focus-visible:ring-offset-2 focus-visible:ring-offset-[#080D18]"
          >
            <UserRound size={16} aria-hidden="true" />
            ورود / ثبت‌نام
          </Link>
        ) : (
          <>
            <Link href={panelHref} className={desktopSecondaryButton}>
              <LayoutDashboard
                size={16}
                className="text-[#BDB7FF]"
                aria-hidden="true"
              />
              <span>{panelLabel}</span>
            </Link>

            <button
              type="button"
              onClick={logout}
              className={desktopIconButton}
              aria-label="خروج از حساب کاربری"
              title="خروج"
            >
              <LogOut size={17} aria-hidden="true" />
            </button>
          </>
        )}
      </div>

      <span aria-hidden="true" className="mx-1 h-7 w-px shrink-0 bg-white/10" />

      <CartNavLink
        itemCount={itemCount}
        receiving={cartBounce}
        className={`${desktopIconButton} relative`}
      />
    </div>
  );
}

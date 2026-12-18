"use client";

import { Menu, X } from "lucide-react";
import { usePathname } from "next/navigation";
import { useState } from "react";

import CartNavLink from "@/app/components/shop/CartNavLink";
import SiteLogo from "@/app/components/ui/SiteLogo";
import { useShopCart } from "@/app/context/ShopCartContext";

import PaymentTrustBar from "./PaymentTrustBar";
import DesktopNav from "./nav/DesktopNav";
import MobileDrawer from "./nav/MobileDrawer";
import NavActions from "./nav/NavActions";
import NavSearch from "./nav/NavSearch";
import { ICON_SIZE, iconButtonClass } from "./nav/nav-styles";

function hidesPaymentTrustBar(pathname: string) {
  return pathname.startsWith("/admin") || pathname === "/design" || pathname.startsWith("/design/");
}

type NavbarProps = {
  standardInstallment: string;
  samsungInstallment: string;
};

export default function Navbar({ standardInstallment, samsungInstallment }: NavbarProps) {
  const pathname = usePathname();
  const { itemCount, cartBounce } = useShopCart();

  const [openPath, setOpenPath] = useState<string | null>(null);

  const isDrawerOpen = openPath === pathname;
  const showTrustBar = !hidesPaymentTrustBar(pathname);

  function toggleDrawer() {
    setOpenPath((current) => (current === pathname ? null : pathname));
  }

  function closeDrawer() {
    setOpenPath(null);
  }

  return (
    <>
      {showTrustBar ? (
        <PaymentTrustBar
          standardInstallment={standardInstallment}
          samsungInstallment={samsungInstallment}
        />
      ) : null}
      <header
        className={`site-chrome fixed inset-x-0 z-50 h-14 border-b border-white/[0.08] bg-[#080D18]/95 shadow-[0_12px_40px_rgba(0,0,0,0.16)] backdrop-blur-2xl xl:h-[4.5rem] ${showTrustBar ? "top-7 xl:top-10" : "top-0"}`}
      >
        <div className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-l from-transparent via-[#665BFF]/70 to-transparent" />

        {/* Mobile */}
        <div
          dir="rtl"
          className="grid h-full grid-cols-[2.75rem_minmax(0,1fr)_2.75rem] items-center gap-2 px-3 xl:hidden"
        >
          <div className="flex justify-self-start">
            <button
              type="button"
              onClick={toggleDrawer}
              data-route-loader-ignore="true"
              className={iconButtonClass}
              aria-label={isDrawerOpen ? "بستن منو" : "باز کردن منو"}
              aria-expanded={isDrawerOpen}
              aria-haspopup="dialog"
            >
              {isDrawerOpen ? (
                <X size={ICON_SIZE} aria-hidden="true" />
              ) : (
                <Menu size={ICON_SIZE} aria-hidden="true" />
              )}
            </button>
          </div>

          <div className="flex min-w-0 justify-center overflow-hidden">
            <SiteLogo onMedia className="origin-center scale-90" />
          </div>

          <div className="flex justify-self-end">
            <CartNavLink
              itemCount={itemCount}
              receiving={cartBounce}
              className={iconButtonClass}
            />
          </div>
        </div>

        {/* Desktop */}
        <div
          dir="rtl"
          className="mx-auto hidden h-full max-w-[90rem] grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-5 px-6 xl:grid 2xl:gap-7"
        >
          {/* Right: Brand */}
          <div className="flex min-w-0 items-center">
            <SiteLogo
              onMedia
              className="gap-3"
              markClassName="transition-transform duration-300 group-hover:rotate-[-4deg]"
            />
          </div>

          {/* Center: Navigation and search */}
          <div className="flex min-w-0 items-center gap-4 2xl:gap-6">
            <DesktopNav />

            <div className="ms-auto w-[clamp(13rem,18vw,18rem)] shrink-0">
              <NavSearch />
            </div>
          </div>

          {/* Left: Account and cart */}
          <div className="flex shrink-0 items-center">
            <NavActions layout="bar" />
          </div>
        </div>
      </header>

      <MobileDrawer open={isDrawerOpen} onClose={closeDrawer} />
    </>
  );
}

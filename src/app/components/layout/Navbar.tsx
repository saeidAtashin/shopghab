"use client";

import { Menu, X } from "lucide-react";
import { usePathname } from "next/navigation";
import { useState } from "react";

import CartNavLink from "@/app/components/shop/CartNavLink";
import SiteLogo from "@/app/components/ui/SiteLogo";
import { useShopCart } from "@/app/context/ShopCartContext";

import DesktopNav from "./nav/DesktopNav";
import MobileDrawer from "./nav/MobileDrawer";
import NavActions from "./nav/NavActions";
import NavSearch from "./nav/NavSearch";
import { ICON_SIZE, iconButtonClass } from "./nav/nav-styles";

export default function Navbar() {
  const pathname = usePathname();
  const { itemCount, cartBounce } = useShopCart();

  // The drawer is automatically closed when the route changes.
  const [openPath, setOpenPath] = useState<string | null>(null);
  const isDrawerOpen = openPath !== null && openPath === pathname;

  function toggleDrawer() {
    setOpenPath((current) => (current === pathname ? null : pathname));
  }

  function closeDrawer() {
    setOpenPath(null);
  }

  return (
    <>
      <header className="site-chrome fixed inset-x-0 top-0 z-50 h-14 border-b border-white/10 bg-[#080D18]/95 backdrop-blur-md xl:h-[4.5rem]">
        {/* Mobile Navbar */}
        <div
          dir="rtl"
          className="grid h-full grid-cols-[2.75rem_minmax(0,1fr)_2.75rem] items-center gap-2 px-3 xl:hidden"
        >
          {/* Menu: right side */}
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

          {/* Logo: centered */}
          <div className="flex min-w-0 justify-center overflow-hidden">
            <SiteLogo onMedia className="origin-center scale-90" />
          </div>

          {/* Cart: left side */}
          <div className="flex justify-self-end">
            <CartNavLink
              itemCount={itemCount}
              receiving={cartBounce}
              className={iconButtonClass}
            />
          </div>
        </div>

        {/* Desktop Navbar */}
        <div
          dir="rtl"
          className="mx-auto hidden h-full max-w-[90rem] items-center gap-4 px-4 sm:px-6 xl:flex"
        >
          <div className="shrink-0">
            <SiteLogo onMedia />
          </div>

          <div className="min-w-0">
            <DesktopNav />
          </div>

          <div className="ms-auto hidden w-52 shrink-0 lg:block xl:w-64">
            <NavSearch />
          </div>

          <div className="flex shrink-0 items-center gap-2">
            <NavActions layout="bar" />
          </div>
        </div>
      </header>

      <MobileDrawer open={isDrawerOpen} onClose={closeDrawer} />
    </>
  );
}

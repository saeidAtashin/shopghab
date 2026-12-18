import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import Script from "next/script";
import { Suspense } from "react";

import "./globals.css";
import Navbar from "./components/layout/Navbar";
import Footer from "./components/layout/Footer";
import InitialScroll from "./components/layout/InitialScroll";
import SkipToContent from "./components/layout/SkipToContent";
import SiteBottomChrome from "./components/layout/SiteBottomChrome";
import SiteFooter from "./components/layout/SiteFooter";
import GoogleAnalytics from "./components/seo/GoogleAnalytics";
import LocalBusinessSchema from "./components/seo/LocalBusinessSchema";
import RouteLoadingOverlay from "./components/ui/RouteLoadingOverlay";
import { AuthProvider } from "./context/AuthContext";
import { PreferredBrandLoaderProvider } from "./context/PreferredBrandLoaderContext";
import { ShopCartProvider } from "./context/ShopCartContext";
import { ThemeProvider } from "./providers/ThemeProvider";
import ThemeColorMeta from "./components/ui/ThemeColorMeta";
import { caseQuote } from "../lib/cases/brands.static";
import { formatToman } from "../lib/shop/format";
import { rootMetadata } from "../lib/seo/metadata";
import { SITE_THEME_COLOR } from "../lib/seo/site";

const standardInstallment = formatToman(Math.round(caseQuote().salePrice / 4));
const samsungInstallment = formatToman(Math.round(caseQuote("samsung").salePrice / 4));

export const metadata: Metadata = rootMetadata;

export const viewport: Viewport = {
  themeColor: SITE_THEME_COLOR,
  width: "device-width",
  initialScale: 1,
};

const vazirmatn = localFont({
  src: [
    {
      path: "../../node_modules/vazirmatn/fonts/webfonts/Vazirmatn-Regular.woff2",
      weight: "400",
      style: "normal",
    },
    {
      path: "../../node_modules/vazirmatn/fonts/webfonts/Vazirmatn-Medium.woff2",
      weight: "500",
      style: "normal",
    },
    {
      path: "../../node_modules/vazirmatn/fonts/webfonts/Vazirmatn-SemiBold.woff2",
      weight: "600",
      style: "normal",
    },
    {
      path: "../../node_modules/vazirmatn/fonts/webfonts/Vazirmatn-Bold.woff2",
      weight: "700",
      style: "normal",
    },
    {
      path: "../../node_modules/vazirmatn/fonts/webfonts/Vazirmatn-Black.woff2",
      weight: "900",
      style: "normal",
    },
  ],
  variable: "--font-vazirmatn",
  display: "swap",
});

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="fa" dir="rtl" suppressHydrationWarning>
      <body
        className={`${vazirmatn.variable} bg-background text-foreground`}
      >
        <Script id="initial-scroll" strategy="beforeInteractive">
          {`(function(){try{var nav=performance.getEntriesByType("navigation")[0];if(!nav||(nav.type!=="navigate"&&nav.type!=="reload"))return;if("scrollRestoration"in history)history.scrollRestoration="manual";if(location.hash==="#main")history.replaceState(null,"",location.pathname+location.search);if(!location.hash)scrollTo(0,0);}catch(e){}})();`}
        </Script>
        <InitialScroll />
        <SkipToContent />
        <ThemeProvider>
        <AuthProvider>
          <ShopCartProvider>
            <PreferredBrandLoaderProvider>
              <GoogleAnalytics />
              <ThemeColorMeta />
              <LocalBusinessSchema />
              <Suspense fallback={null}>
                <RouteLoadingOverlay />
              </Suspense>
              <Navbar
                standardInstallment={standardInstallment}
                samsungInstallment={samsungInstallment}
              />
              <SiteBottomChrome>
                {children}
                <Suspense fallback={null}>
                  <SiteFooter>
                    <Footer />
                  </SiteFooter>
                </Suspense>
              </SiteBottomChrome>
            </PreferredBrandLoaderProvider>
          </ShopCartProvider>
        </AuthProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}

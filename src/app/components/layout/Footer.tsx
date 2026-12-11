import Link from "next/link";
import type {
  ImgHTMLAttributes,
  ReactNode,
} from "react";

import {
  ArrowUpLeft,
  Mail,
  MapPin,
  MessageCircle,
  Phone,
  ShieldCheck,
} from "lucide-react";

import { developer } from "@/lib/developer";

import {
  SITE_ADDRESS_DISPLAY,
  SITE_BRAND,
  SITE_PHONE,
  SITE_PHONE_DISPLAY,
  SITE_WHATSAPP_URL,
} from "@/lib/seo/site";

import {
  footerInfoLinks,
  footerQuickLinks,
} from "@/lib/site-nav";

// --------------------------------------------------
// Constants
// --------------------------------------------------

const ENAMAD_ID = "8225703";

const ENAMAD_CODE =
  "aGqRXBnZPn4CWDSu8wNBlQ9C70ZQQHzD";

const ENAMAD_URL =
  `https://trustseal.enamad.ir/?id=${ENAMAD_ID}&Code=${ENAMAD_CODE}`;

const ENAMAD_IMAGE_URL =
  `https://trustseal.enamad.ir/logo.aspx?id=${ENAMAD_ID}&Code=${ENAMAD_CODE}`;

const FOOTER_LINK_CLASS =
  "block w-fit text-sm leading-7 text-[#929DB3] transition-colors duration-200 hover:text-white focus-visible:rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8B83FF]";

// React does not include Enamad's custom `code` attribute
// in the standard image attribute types.
// Keep it in the rendered HTML for Enamad compatibility.
const ENAMAD_IMAGE_ATTRIBUTES = {
  code: ENAMAD_CODE,
} as ImgHTMLAttributes<HTMLImageElement> & {
  code: string;
};

// --------------------------------------------------
// Components
// --------------------------------------------------

function FooterLinkList({
  title,
  links,
}: {
  title: string;
  links: typeof footerQuickLinks;
}) {
  return (
    <nav
      aria-label={title}
      className="min-w-0 text-right"
    >
      <h2 className="mb-5 text-sm font-bold text-white">
        {title}
      </h2>

      <ul className="space-y-2">
        {links.map((link) => (
          <li key={link.href}>
            <Link
              href={link.href}
              className={FOOTER_LINK_CLASS}
            >
              {link.title}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}

function ContactLink({
  href,
  icon,
  label,
  value,
  external = false,
  valueDirection = "rtl",
}: {
  href: string;
  icon: ReactNode;
  label: string;
  value: string;
  external?: boolean;
  valueDirection?: "ltr" | "rtl";
}) {
  return (
    <a
      href={href}
      dir="rtl"
      target={external ? "_blank" : undefined}
      rel={external ? "noopener noreferrer" : undefined}
      className="group flex min-w-0 items-center gap-3 rounded-xl border border-white/[0.06] bg-white/[0.025] p-3 text-right transition-all duration-200 hover:border-[#625BCE]/40 hover:bg-[#625BCE]/[0.07] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8B83FF]"
    >
      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#625BCE]/10 text-[#A7A0FF] transition-colors group-hover:bg-[#625BCE]/20">
        {icon}
      </span>

      <span className="min-w-0 flex-1 text-right">
        <span className="block text-[11px] text-[#78829A]">
          {label}
        </span>

        <span
          dir={valueDirection}
          className={`mt-1 block truncate text-sm font-medium text-[#D5D8E3] transition-colors group-hover:text-white ${
            valueDirection === "ltr"
              ? "text-left"
              : "text-right"
          }`}
        >
          {value}
        </span>
      </span>

      <ArrowUpLeft
        aria-hidden="true"
        className="h-3.5 w-3.5 shrink-0 text-[#78829A] opacity-0 transition-all duration-200 group-hover:-translate-x-0.5 group-hover:opacity-100"
      />
    </a>
  );
}

// --------------------------------------------------
// Footer
// --------------------------------------------------

export default function Footer() {
  const year = new Date().getFullYear();

  return (
    <footer
      dir="rtl"
      className="relative mt-20 overflow-hidden border-t border-white/[0.08] bg-[#080D18] text-[#9AA3B8]"
    >
      {/* Decorative Accent */}

      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-l from-transparent via-[#625BCE]/60 to-transparent"
      />

      <div
        aria-hidden="true"
        className="pointer-events-none absolute -left-40 top-0 h-72 w-72 rounded-full bg-[#5145FF]/[0.045] blur-[100px]"
      />

      <div className="relative mx-auto max-w-[90rem] px-5 sm:px-8 lg:px-10">

        {/* Main Footer */}

        <div className="grid gap-10 py-12 sm:grid-cols-2 lg:grid-cols-[1.4fr_0.8fr_0.8fr_1.15fr] lg:gap-12 lg:py-16">

          {/* Brand */}

          <div className="min-w-0 text-right">
            <Link
              href="/"
              aria-label={`صفحه اصلی ${SITE_BRAND}`}
              className="inline-block rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8B83FF]"
            >
              <span className="text-xl font-black tracking-tight text-white">
                {SITE_BRAND}
              </span>
            </Link>

            <p className="mt-5 max-w-sm text-sm leading-8 text-[#929DB3]">
              طراحی و فروش قاب موبایل اختصاصی با چاپ باکیفیت،
              تنوع طرح و توجه به جزئیات. قاب گوشی‌ات را مطابق
              سلیقه خودت انتخاب کن.
            </p>

            {/* Enamad */}

            <div className="mt-7 inline-flex max-w-full items-center gap-4 rounded-2xl border border-white/[0.07] bg-white/[0.025] p-3.5 text-right">
              <a
                href={ENAMAD_URL}
                target="_blank"
                rel="noopener noreferrer"
                referrerPolicy="origin"
                aria-label="مشاهده نماد اعتماد الکترونیکی"
                className="flex h-[76px] w-[76px] shrink-0 items-center justify-center rounded-xl bg-white p-2 transition-transform duration-200 hover:scale-[1.03] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8B83FF]"
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  {...ENAMAD_IMAGE_ATTRIBUTES}
                  src={ENAMAD_IMAGE_URL}
                  alt="نماد اعتماد الکترونیکی"
                  referrerPolicy="origin"
                  width={72}
                  height={72}
                  loading="lazy"
                  style={{ cursor: "pointer" }}
                  className="h-full w-full object-contain"
                />
              </a>

              <div className="min-w-0">
                <div className="flex items-center gap-1.5 text-xs font-bold text-[#DCE1EF]">
                  <ShieldCheck className="h-4 w-4 shrink-0 text-emerald-400" />
                  <span>نماد اعتماد الکترونیکی</span>
                </div>

                <p className="mt-2 max-w-[150px] text-[11px] leading-6 text-[#78829A]">
                  مشاهده و بررسی اطلاعات اعتبار فروشگاه
                </p>

                <a
                  href={ENAMAD_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  referrerPolicy="origin"
                  className="mt-1 inline-flex items-center gap-1 text-[11px] font-semibold text-[#A7A0FF] transition-colors hover:text-white"
                >
                  مشاهده نماد
                  <ArrowUpLeft className="h-3 w-3" />
                </a>
              </div>
            </div>
          </div>

          {/* Quick Links */}

          <FooterLinkList
            title="دسترسی سریع"
            links={footerQuickLinks}
          />

          {/* Information Links */}

          <FooterLinkList
            title="اطلاعات و راهنما"
            links={footerInfoLinks}
          />

          {/* Contact */}

          <div className="min-w-0 text-right">
            <h2 className="mb-5 text-sm font-bold text-white">
              راه‌های ارتباطی
            </h2>

            <div className="space-y-3">
              <ContactLink
                href={`tel:${SITE_PHONE}`}
                icon={<Phone className="h-4 w-4" />}
                label="تماس تلفنی"
                value={SITE_PHONE_DISPLAY}
                valueDirection="ltr"
              />

              <ContactLink
                href={SITE_WHATSAPP_URL}
                icon={<MessageCircle className="h-4 w-4" />}
                label="پشتیبانی واتساپ"
                value={SITE_PHONE_DISPLAY}
                valueDirection="ltr"
                external
              />

              <div className="flex items-start gap-3 rounded-xl border border-white/[0.06] bg-white/[0.025] p-3 text-right">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#625BCE]/10 text-[#A7A0FF]">
                  <MapPin className="h-4 w-4" />
                </span>

                <div className="min-w-0 flex-1">
                  <p className="text-[11px] text-[#78829A]">
                    نشانی
                  </p>

                  <p className="mt-1 text-sm leading-7 text-[#D5D8E3]">
                    {SITE_ADDRESS_DISPLAY}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Bottom Bar */}

        <div className="border-t border-white/[0.08] py-6">
          <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">

            {/* Copyright */}

            <p className="text-center text-xs leading-6 text-[#78829A] sm:text-right">
              © {year} {SITE_BRAND}.
              <span className="mr-1">
                تمامی حقوق محفوظ است.
              </span>
            </p>

            {/* Developer Credit */}

            <div className="flex flex-col items-center gap-2.5 text-xs sm:flex-row sm:gap-4">
              <span className="text-[#78829A]">
                {developer.creditLabel}
              </span>

              <span className="font-semibold text-[#D5D8E3]">
                {developer.nameFa}
              </span>

              <div className="flex flex-wrap items-center justify-center gap-3">
                <a
                  href={`mailto:${developer.email}`}
                  dir="ltr"
                  className="inline-flex items-center gap-1.5 text-[#929DB3] transition-colors hover:text-[#C4C0FF] focus-visible:rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8B83FF]"
                >
                  <Mail className="h-3.5 w-3.5" />
                  <span>{developer.email}</span>
                </a>

                <span
                  aria-hidden="true"
                  className="hidden h-3 w-px bg-white/10 sm:block"
                />

                <a
                  href={developer.phoneHref}
                  dir="ltr"
                  className="text-[#929DB3] transition-colors hover:text-[#C4C0FF] focus-visible:rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8B83FF]"
                >
                  {developer.phoneDisplay}
                </a>
              </div>
            </div>
          </div>
        </div>

      </div>
    </footer>
  );
}
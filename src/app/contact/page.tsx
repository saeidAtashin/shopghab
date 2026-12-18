import type { ReactNode } from "react";
import Link from "next/link";

import {
  ArrowLeft,
  ArrowUpLeft,
  CheckCircle2,
  ClipboardList,
  ExternalLink,
  MapPin,
  MessageCircle,
  Package,
  Palette,
  Phone,
  Search,
  ShieldCheck,
  ShoppingBag,
  UserRound,
} from "lucide-react";

import PageShell from "@/app/components/seo/PageShell";
import { createPageMetadata } from "@/lib/seo/metadata";

import {
  SITE_ADDRESS_DISPLAY,
  SITE_PHONE,
  SITE_PHONE_DISPLAY,
  SITE_WHATSAPP_URL,
} from "@/lib/seo/site";

// --------------------------------------------------
// SEO
// --------------------------------------------------

const PATH = "/contact";
const TITLE = "تماس با ما";

const DESCRIPTION =
  "راه‌های ارتباط با شاپ قاب؛ تماس با پشتیبانی، ارتباط در واتساپ و مشاهده نشانی برای پرسش درباره سفارش، طراحی، چاپ و ارسال قاب موبایل.";

export const metadata = createPageMetadata({
  title: TITLE,
  description: DESCRIPTION,
  path: PATH,
  keywords: [
    "تماس با شاپ قاب",
    "پشتیبانی شاپ قاب",
    "شماره تماس شاپ قاب",
    "واتساپ شاپ قاب",
    "پیگیری سفارش قاب موبایل",
    "فروش قاب موبایل",
  ],
});

// --------------------------------------------------
// Contact Card
// --------------------------------------------------

type ContactCardProps = {
  icon: ReactNode;
  title: string;
  description: string;
  accent: "cyan" | "green" | "violet";
  children: ReactNode;
};

const ACCENTS = {
  cyan: {
    icon: "bg-cyan-500/10 text-cyan-400",
    hover: "hover:border-cyan-500/30",
    button:
      "border-cyan-500/20 bg-cyan-500/10 text-cyan-300 hover:bg-cyan-500/15",
  },
  green: {
    icon: "bg-emerald-500/10 text-emerald-400",
    hover: "hover:border-emerald-500/30",
    button:
      "border-emerald-500/20 bg-emerald-500/10 text-emerald-300 hover:bg-emerald-500/15",
  },
  violet: {
    icon: "bg-violet-500/10 text-violet-400",
    hover: "hover:border-violet-500/30",
    button:
      "border-violet-500/20 bg-violet-500/10 text-violet-300 hover:bg-violet-500/15",
  },
} as const;

function ContactCard({
  icon,
  title,
  description,
  accent,
  children,
}: ContactCardProps) {
  const styles = ACCENTS[accent];

  return (
    <article
      className={`group flex h-full min-w-0 flex-col rounded-2xl border border-border bg-card/50 p-5 transition-all duration-300 hover:-translate-y-1 hover:bg-card/80 sm:p-6 ${styles.hover}`}
    >
      <div className="flex items-start gap-3">
        <div
          className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${styles.icon}`}
        >
          {icon}
        </div>

        <div className="min-w-0 pt-0.5">
          <h2 className="font-bold text-foreground">
            {title}
          </h2>

          <p className="mt-1.5 text-xs leading-6 text-muted">
            {description}
          </p>
        </div>
      </div>

      <div className="mt-auto pt-6">
        {children}
      </div>
    </article>
  );
}

// --------------------------------------------------
// Quick Link
// --------------------------------------------------

function QuickLink({
  href,
  icon,
  title,
  description,
}: {
  href: string;
  icon: ReactNode;
  title: string;
  description: string;
}) {
  return (
    <Link
      href={href}
      className="group flex min-w-0 items-center gap-3 rounded-xl border border-border bg-background/50 p-4 text-right transition-all hover:border-cyan-500/30 hover:bg-cyan-500/[0.035] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-500"
    >
      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-cyan-500/10 text-cyan-400 transition-transform group-hover:scale-105">
        {icon}
      </span>

      <span className="min-w-0 flex-1">
        <span className="block text-sm font-bold text-foreground">
          {title}
        </span>

        <span className="mt-1 block text-xs leading-5 text-muted">
          {description}
        </span>
      </span>

      <ArrowLeft className="h-4 w-4 shrink-0 text-muted transition-transform group-hover:-translate-x-1 group-hover:text-cyan-400" />
    </Link>
  );
}

// --------------------------------------------------
// Page
// --------------------------------------------------

export default function ContactPage() {
  return (
    <main
      id="main"
      tabIndex={-1}
      dir="rtl"
      className="min-h-screen bg-background pt-[7.75rem] xl:pt-[8.5rem] text-foreground outline-none"
    >
      <PageShell
        currentPath={PATH}
        containerClassName="w-full"
        className="w-full pb-16 sm:pb-20"
      >
        {/* Main Container */}

        <div className="mx-auto w-full max-w-6xl px-4 sm:px-6 lg:px-8">

          {/* Header */}

          <header className="relative overflow-hidden rounded-3xl border border-cyan-500/10 bg-gradient-to-br from-[#101A32] via-[#0B1224] to-[#080D19] px-5 py-9 sm:px-9 sm:py-12 lg:px-12 lg:py-14">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -left-20 -top-24 h-72 w-72 rounded-full bg-cyan-500/[0.08] blur-[90px]"
            />

            <div
              aria-hidden="true"
              className="pointer-events-none absolute -bottom-28 right-1/3 h-64 w-64 rounded-full bg-violet-500/[0.06] blur-[90px]"
            />

            <div className="relative grid items-center gap-8 md:grid-cols-[minmax(0,1fr)_auto]">
              <div className="max-w-2xl">
                <div className="inline-flex items-center gap-2 rounded-full border border-cyan-500/20 bg-cyan-500/[0.08] px-3 py-1.5 text-xs font-semibold text-cyan-400">
                  <MessageCircle className="h-3.5 w-3.5" />
                  ارتباط با شاپ قاب
                </div>

                <h1 className="mt-6 text-3xl font-black tracking-tight text-white sm:text-4xl lg:text-5xl">
                  {TITLE}
                </h1>

                <p className="mt-5 max-w-xl text-sm leading-8 text-[#A7B0C4] sm:text-base">
                  برای پرسش درباره سفارش، انتخاب مدل گوشی یا
                  طراحی قاب اختصاصی می‌توانی از راه‌های ارتباطی
                  زیر با ما در تماس باشی.
                </p>

                <div className="mt-7 flex flex-wrap gap-3">
                  <a
                    href={SITE_WHATSAPP_URL}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center justify-center gap-2 rounded-xl bg-cyan-500 px-5 py-3 text-sm font-bold text-black transition hover:bg-cyan-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300"
                  >
                    <MessageCircle className="h-4 w-4" />
                    گفت‌وگو در واتساپ
                    <ExternalLink className="h-3.5 w-3.5" />
                  </a>

                  <a
                    href={`tel:${SITE_PHONE}`}
                    className="inline-flex items-center justify-center gap-2 rounded-xl border border-white/10 bg-white/[0.04] px-5 py-3 text-sm font-bold text-white transition hover:border-white/20 hover:bg-white/[0.08]"
                  >
                    <Phone className="h-4 w-4" />
                    تماس تلفنی
                  </a>
                </div>
              </div>

              <div className="hidden h-36 w-36 items-center justify-center rounded-[2rem] border border-cyan-500/15 bg-cyan-500/[0.045] text-cyan-400 md:flex lg:h-44 lg:w-44">
                <MessageCircle className="h-16 w-16 stroke-[1.3] lg:h-20 lg:w-20" />
              </div>
            </div>

            <div className="relative mt-9 flex flex-wrap items-center gap-x-6 gap-y-3 border-t border-white/[0.08] pt-5 text-xs text-[#9AA8BD]">
              <span className="inline-flex items-center gap-2">
                <ShieldCheck className="h-4 w-4 text-cyan-400" />
                راه‌های ارتباطی فروشگاه
              </span>

              <span className="inline-flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 text-emerald-400" />
                پیگیری سفارش و پشتیبانی
              </span>
            </div>
          </header>

          {/* Contact Methods */}

          <section className="mt-12">
            <div className="mb-6">
              <p className="text-xs font-bold text-cyan-400">
                در ارتباط باشیم
              </p>

              <h2 className="mt-2 text-xl font-black text-foreground sm:text-2xl">
                راه‌های ارتباط با ما
              </h2>

              <p className="mt-2 text-sm leading-7 text-muted">
                روش مناسب خودت را برای ارتباط با پشتیبانی انتخاب کن.
              </p>
            </div>

            <div className="grid items-stretch gap-4 md:grid-cols-2 lg:grid-cols-3">

              {/* Phone */}

              <ContactCard
                accent="cyan"
                icon={<Phone className="h-5 w-5" />}
                title="تماس تلفنی"
                description="برای پرسش درباره محصولات، سفارش‌ها و خدمات فروشگاه با ما تماس بگیر."
              >
                <div className="rounded-xl border border-border bg-background/60 p-4">
                  <p className="text-[11px] text-muted">
                    شماره پشتیبانی
                  </p>

                  <p
                    dir="ltr"
                    className="mt-2 text-left text-lg font-black tracking-wide text-foreground"
                  >
                    {SITE_PHONE_DISPLAY}
                  </p>
                </div>

                <a
                  href={`tel:${SITE_PHONE}`}
                  className={`mt-4 flex min-h-11 items-center justify-center gap-2 rounded-xl border px-4 py-3 text-sm font-bold transition ${ACCENTS.cyan.button}`}
                >
                  تماس با پشتیبانی
                  <Phone className="h-4 w-4" />
                </a>
              </ContactCard>

              {/* WhatsApp */}

              <ContactCard
                accent="green"
                icon={<MessageCircle className="h-5 w-5" />}
                title="واتساپ"
                description="برای ارسال پیام و مطرح کردن پرسش‌های مربوط به محصولات و سفارش‌ها از واتساپ استفاده کن."
              >
                <div className="rounded-xl border border-border bg-background/60 p-4">
                  <p className="text-[11px] text-muted">
                    شماره واتساپ
                  </p>

                  <p
                    dir="ltr"
                    className="mt-2 text-left text-lg font-black tracking-wide text-foreground"
                  >
                    {SITE_PHONE_DISPLAY}
                  </p>
                </div>

                <a
                  href={SITE_WHATSAPP_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={`mt-4 flex min-h-11 items-center justify-center gap-2 rounded-xl border px-4 py-3 text-sm font-bold transition ${ACCENTS.green.button}`}
                >
                  شروع گفت‌وگو
                  <ExternalLink className="h-4 w-4" />
                </a>
              </ContactCard>

              {/* Address */}

              <ContactCard
                accent="violet"
                icon={<MapPin className="h-5 w-5" />}
                title="نشانی"
                description="اطلاعات نشانی ثبت‌شده فروشگاه:"
              >
                <div className="flex min-h-[104px] items-start gap-3 rounded-xl border border-border bg-background/60 p-4">
                  <MapPin className="mt-1 h-4 w-4 shrink-0 text-violet-400" />

                  <p className="break-words text-sm leading-7 text-foreground">
                    {SITE_ADDRESS_DISPLAY}
                  </p>
                </div>

                <div className="mt-4 flex items-center gap-2 text-xs text-muted">
                  <ShieldCheck className="h-4 w-4 text-violet-400" />
                  نشانی اطلاعاتی فروشگاه
                </div>
              </ContactCard>
            </div>
          </section>

          {/* Order Tracking */}

          <section className="mt-12 overflow-hidden rounded-3xl border border-cyan-500/15 bg-gradient-to-l from-cyan-500/[0.07] via-card/50 to-card/50 p-5 sm:p-7">
            <div className="flex flex-col gap-5 md:flex-row md:items-center md:justify-between">
              <div className="flex items-start gap-4">
                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-cyan-500/10 text-cyan-400">
                  <Package className="h-6 w-6" />
                </div>

                <div>
                  <h2 className="text-lg font-black text-foreground">
                    سفارش ثبت کرده‌ای؟
                  </h2>

                  <p className="mt-2 max-w-xl text-sm leading-7 text-muted">
                    برای مشاهده وضعیت سفارش و پیگیری مراحل آن،
                    لازم نیست حتماً با پشتیبانی تماس بگیری.
                    می‌توانی از صفحه پیگیری سفارش استفاده کنی.
                  </p>
                </div>
              </div>

              <Link
                href="/tracking"
                className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-cyan-500 px-5 py-3 text-sm font-bold text-black transition hover:bg-cyan-400"
              >
                پیگیری سفارش
                <Search className="h-4 w-4" />
              </Link>
            </div>
          </section>

          {/* Before Contact */}

          <section className="mt-12">
            <div className="mb-6">
              <p className="text-xs font-bold text-cyan-400">
                برای پیگیری سریع‌تر
              </p>

              <h2 className="mt-2 text-xl font-black text-foreground">
                قبل از ارتباط با پشتیبانی
              </h2>

              <p className="mt-2 text-sm leading-7 text-muted">
                آماده داشتن اطلاعات زیر کمک می‌کند درخواستت راحت‌تر بررسی شود.
              </p>
            </div>

            <div className="grid gap-3 sm:grid-cols-3">
              <div className="flex items-start gap-3 rounded-2xl border border-border bg-card/40 p-4">
                <ClipboardList className="mt-0.5 h-5 w-5 shrink-0 text-cyan-400" />

                <div>
                  <h3 className="text-sm font-bold text-foreground">
                    کد سفارش
                  </h3>

                  <p className="mt-1 text-xs leading-6 text-muted">
                    برای پیگیری سفارش ثبت‌شده، کد سفارش را آماده داشته باش.
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3 rounded-2xl border border-border bg-card/40 p-4">
                <Phone className="mt-0.5 h-5 w-5 shrink-0 text-cyan-400" />

                <div>
                  <h3 className="text-sm font-bold text-foreground">
                    شماره موبایل
                  </h3>

                  <p className="mt-1 text-xs leading-6 text-muted">
                    شماره‌ای که هنگام ثبت سفارش وارد کرده‌ای را اعلام کن.
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3 rounded-2xl border border-border bg-card/40 p-4">
                <ShoppingBag className="mt-0.5 h-5 w-5 shrink-0 text-cyan-400" />

                <div>
                  <h3 className="text-sm font-bold text-foreground">
                    مشخصات محصول
                  </h3>

                  <p className="mt-1 text-xs leading-6 text-muted">
                    مدل گوشی یا نام طرح موردنظر را مشخص کن.
                  </p>
                </div>
              </div>
            </div>
          </section>

          {/* Other Useful Pages */}

          <section className="mt-12">
            <div className="mb-5">
              <h2 className="text-lg font-black text-foreground">
                شاید این بخش‌ها هم به کارت بیایند
              </h2>
            </div>

            <div className="grid gap-3 md:grid-cols-3">
              <QuickLink
                href="/dashboard"
                icon={<UserRound className="h-5 w-5" />}
                title="پنل کاربری"
                description="مشاهده سفارش‌ها و حساب کاربری"
              />

              <QuickLink
                href="/tracking"
                icon={<Search className="h-5 w-5" />}
                title="پیگیری سفارش"
                description="بررسی وضعیت سفارش ثبت‌شده"
              />

              <QuickLink
                href="/create"
                icon={<Palette className="h-5 w-5" />}
                title="طراحی قاب"
                description="ساخت طرح اختصاصی برای گوشی"
              />
            </div>
          </section>

          {/* Final CTA */}

          <section className="mt-12 rounded-3xl border border-border bg-card/40 px-5 py-8 text-center sm:px-8">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-cyan-500/10 text-cyan-400">
              <MessageCircle className="h-6 w-6" />
            </div>

            <h2 className="mt-4 text-xl font-black text-foreground">
              هنوز سؤالی داری؟
            </h2>

            <p className="mx-auto mt-2 max-w-lg text-sm leading-7 text-muted">
              از طریق واتساپ پیام بده یا با شماره پشتیبانی تماس بگیر.
              راه ارتباطی موردنظرت را انتخاب کن.
            </p>

            <div className="mt-6 flex flex-wrap justify-center gap-3">
              <a
                href={SITE_WHATSAPP_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-cyan-500 px-5 py-3 text-sm font-bold text-black transition hover:bg-cyan-400"
              >
                <MessageCircle className="h-4 w-4" />
                واتساپ
                <ArrowUpLeft className="h-4 w-4" />
              </a>

              <a
                href={`tel:${SITE_PHONE}`}
                className="inline-flex items-center justify-center gap-2 rounded-xl border border-border bg-background px-5 py-3 text-sm font-bold text-foreground transition hover:border-cyan-500/40 hover:text-cyan-400"
              >
                <Phone className="h-4 w-4" />
                تماس تلفنی
              </a>
            </div>
          </section>

        </div>
      </PageShell>
    </main>
  );
}
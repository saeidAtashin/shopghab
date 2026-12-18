import type { ReactNode } from "react";
import Link from "next/link";

import {
  ArrowLeft,
  ArrowUpLeft,
  Check,
  CheckCircle2,
  ChevronDown,
  Eye,
  Layers3,
  Package,
  Palette,
  Printer,
  Search,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Truck,
  WandSparkles,
} from "lucide-react";

import PageShell from "@/app/components/seo/PageShell";
import { createPageMetadata } from "@/lib/seo/metadata";
import { SITE_BRAND } from "@/lib/seo/site";

// --------------------------------------------------
// SEO
// --------------------------------------------------

const PATH = "/about-us";

const TITLE = "درباره ما";

const DESCRIPTION =
  "با شاپ قاب آشنا شوید؛ تجربه‌ای برای انتخاب مدل گوشی، ساخت قاب موبایل اختصاصی، مشاهده پیش‌نمایش طرح و سفارش چاپ با ارسال به سراسر ایران.";

export const metadata = createPageMetadata({
  title: TITLE,
  description: DESCRIPTION,
  path: PATH,
  keywords: [
    "درباره شاپ قاب",
    "درباره ShopGhab",
    "فروش قاب موبایل",
    "طراحی قاب گوشی",
    "چاپ قاب اختصاصی",
    "ساخت قاب موبایل",
    "قاب گوشی سفارشی",
  ],
});

// --------------------------------------------------
// Shared Components
// --------------------------------------------------

function SectionHeading({
  eyebrow,
  title,
  description,
  align = "right",
}: {
  eyebrow: string;
  title: string;
  description: string;
  align?: "right" | "center";
}) {
  const centered = align === "center";

  return (
    <div
      className={`mb-8 ${
        centered ? "mx-auto max-w-2xl text-center" : "max-w-2xl text-right"
      }`}
    >
      <p className="text-xs font-bold tracking-wide text-cyan-400">{eyebrow}</p>

      <h2 className="mt-3 text-2xl font-black leading-tight text-foreground sm:text-3xl">
        {title}
      </h2>

      <p className="mt-4 text-sm leading-8 text-muted sm:text-base">
        {description}
      </p>
    </div>
  );
}

// --------------------------------------------------
// Feature Card
// --------------------------------------------------

type Feature = {
  icon: ReactNode;
  title: string;
  description: string;
};

const FEATURES: Feature[] = [
  {
    icon: <Smartphone className="h-5 w-5" />,
    title: "انتخاب مدل گوشی",
    description:
      "ابتدا برند و مدل گوشی را انتخاب می‌کنی تا طراحی قاب متناسب با دستگاهت انجام شود.",
  },
  {
    icon: <Palette className="h-5 w-5" />,
    title: "طرح‌های آماده و اختصاصی",
    description:
      "می‌توانی از میان طرح‌های موجود انتخاب کنی یا ایده و سلیقه خودت را به یک قاب اختصاصی تبدیل کنی.",
  },
  {
    icon: <Eye className="h-5 w-5" />,
    title: "پیش‌نمایش پیش از سفارش",
    description:
      "پیش از نهایی کردن سفارش، ظاهر طرح را روی قاب مشاهده می‌کنی و با دید روشن‌تری تصمیم می‌گیری.",
  },
  {
    icon: <Printer className="h-5 w-5" />,
    title: "چاپ طرح انتخابی",
    description:
      "پس از نهایی شدن طرح و ثبت سفارش، قاب برای چاپ و آماده‌سازی فرایند سفارش در نظر گرفته می‌شود.",
  },
  {
    icon: <Truck className="h-5 w-5" />,
    title: "ارسال به سراسر ایران",
    description:
      "سفارش پس از آماده‌سازی برای ارسال به مقصد موردنظر در سراسر ایران فرستاده می‌شود.",
  },
  {
    icon: <Search className="h-5 w-5" />,
    title: "امکان پیگیری سفارش",
    description:
      "پس از ثبت سفارش می‌توانی از صفحه پیگیری، وضعیت سفارش خودت را دنبال کنی.",
  },
];

function FeatureCard({ feature, index }: { feature: Feature; index: number }) {
  return (
    <article className="group relative overflow-hidden rounded-2xl border border-border bg-card/40 p-5 transition-all duration-300 hover:-translate-y-1 hover:border-cyan-500/30 hover:bg-card/70 sm:p-6">
      <span className="absolute left-5 top-5 text-xs font-bold text-white/15">
        {String(index + 1).padStart(2, "0")}
      </span>

      <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-cyan-500/15 bg-cyan-500/[0.08] text-cyan-400 transition-transform duration-300 group-hover:scale-105">
        {feature.icon}
      </div>

      <h3 className="mt-5 text-base font-bold text-foreground">
        {feature.title}
      </h3>

      <p className="mt-3 text-sm leading-7 text-muted">{feature.description}</p>
    </article>
  );
}

// --------------------------------------------------
// Process Step
// --------------------------------------------------

type ProcessStep = {
  number: string;
  icon: ReactNode;
  title: string;
  description: string;
};

const PROCESS_STEPS: ProcessStep[] = [
  {
    number: "۰۱",
    icon: <Smartphone className="h-5 w-5" />,
    title: "مدل گوشی را انتخاب کن",
    description:
      "برند و مدل گوشی خودت را مشخص کن تا قاب متناسب با دستگاهت انتخاب شود.",
  },
  {
    number: "۰۲",
    icon: <WandSparkles className="h-5 w-5" />,
    title: "طرح موردعلاقه‌ات را بساز",
    description:
      "از طرح‌های آماده استفاده کن یا طراحی اختصاصی خودت را انجام بده.",
  },
  {
    number: "۰۳",
    icon: <Eye className="h-5 w-5" />,
    title: "پیش‌نمایش را بررسی کن",
    description:
      "نتیجه طراحی را روی قاب ببین و پس از بررسی، سفارش را نهایی کن.",
  },
  {
    number: "۰۴",
    icon: <Package className="h-5 w-5" />,
    title: "سفارش را تحویل بگیر",
    description:
      "قاب پس از ثبت سفارش برای چاپ و آماده‌سازی فرستاده می‌شود و به مقصد ارسال خواهد شد.",
  },
];

function ProcessCard({ step, index }: { step: ProcessStep; index: number }) {
  const isLastStep = index === PROCESS_STEPS.length - 1;

  return (
    <article dir="rtl" className="relative min-w-0 text-right">
      {/* Step Icon and Number */}

      <div className="flex-row-reverse items-center justify-between">
        <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border border-cyan-500/20 bg-cyan-500/[0.08] text-cyan-400">
          {step.icon}
        </div>

        <span
          dir="rtl"
          className="text-sm font-black tracking-wider text-cyan-400/50"
        >
          مرحله {step.number}
        </span>
      </div>

      {/* Step Content */}

      <h3 className="mt-5 text-base font-bold text-white">{step.title}</h3>

      <p className="mt-3 text-sm leading-7 text-[#929DB3]">
        {step.description}
      </p>

      {/* Connector: Right to Left */}
{/* 
      {!isLastStep && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -left-4 top-6 hidden w-8 items-center lg:flex"
        >
          <div className="h-px w-full bg-gradient-to-l from-cyan-500/50 to-transparent" />
          <ArrowLeft className="absolute -left-1 h-3.5 w-3.5 text-cyan-500/60" />
        </div>
      )} */}
    </article>
  );
}

// --------------------------------------------------
// Design Type Card
// --------------------------------------------------

function DesignTypeCard({
  icon,
  label,
  title,
  description,
  points,
  href,
  action,
  featured = false,
}: {
  icon: ReactNode;
  label: string;
  title: string;
  description: string;
  points: string[];
  href: string;
  action: string;
  featured?: boolean;
}) {
  return (
    <article
      className={`relative flex h-full flex-col overflow-hidden rounded-3xl border p-6 sm:p-8 ${
        featured
          ? "border-cyan-500/25 bg-gradient-to-br from-cyan-500/[0.09] via-card/70 to-card/50"
          : "border-border bg-card/40"
      }`}
    >
      {featured && (
        <div className="absolute left-6 top-6 rounded-full border border-cyan-500/20 bg-cyan-500/10 px-3 py-1 text-[10px] font-bold text-cyan-400">
          انتخاب خلاقانه‌تر
        </div>
      )}

      <div
        className={`flex h-12 w-12 items-center justify-center rounded-2xl ${
          featured
            ? "bg-cyan-500/15 text-cyan-400"
            : "bg-white/[0.06] text-[#C2C9D9]"
        }`}
      >
        {icon}
      </div>

      <p className="mt-6 text-xs font-semibold text-cyan-400">{label}</p>

      <h3 className="mt-2 text-xl font-black text-white">{title}</h3>

      <p className="mt-3 text-sm leading-8 text-muted">{description}</p>

      <ul className="mt-6 space-y-3">
        {points.map((point) => (
          <li
            key={point}
            className="flex items-start gap-2.5 text-sm text-[#C2C9D9]"
          >
            <Check className="mt-0.5 h-4 w-4 shrink-0 text-cyan-400" />
            <span>{point}</span>
          </li>
        ))}
      </ul>

      <div className="mt-auto pt-8">
        <Link
          href={href}
          className={`flex min-h-12 items-center justify-center gap-2 rounded-xl px-5 py-3 text-sm font-bold transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400 ${
            featured
              ? "bg-cyan-500 text-black hover:bg-cyan-400"
              : "border border-border bg-background/60 text-foreground hover:border-cyan-500/30 hover:text-cyan-400"
          }`}
        >
          {action}
          <ArrowLeft className="h-4 w-4" />
        </Link>
      </div>
    </article>
  );
}

// --------------------------------------------------
// FAQ
// --------------------------------------------------

const FAQS = [
  {
    question: "چطور می‌توانم برای گوشی خودم قاب طراحی کنم؟",
    answer:
      "ابتدا وارد بخش طراحی شو، برند و مدل گوشی را انتخاب کن و سپس طرح موردنظرت را انتخاب یا طراحی کن. قبل از ثبت نهایی سفارش می‌توانی پیش‌نمایش قاب را بررسی کنی.",
  },
  {
    question: "آیا می‌توانم از طرح‌های آماده استفاده کنم؟",
    answer:
      "بله. می‌توانی به‌جای شروع طراحی از ابتدا، از طرح‌های آماده استفاده کنی و گزینه مناسب خودت را انتخاب کنی.",
  },
  {
    question: "آیا قبل از سفارش می‌توانم ظاهر قاب را ببینم؟",
    answer:
      "بله. پیش‌نمایش طرح به تو کمک می‌کند قبل از نهایی کردن سفارش، ظاهر طراحی‌شده روی قاب را بررسی کنی.",
  },
  {
    question: "ارسال سفارش به چه شهرهایی انجام می‌شود؟",
    answer: "ارسال سفارش‌های شاپ قاب به سراسر ایران انجام می‌شود.",
  },
  {
    question: "چطور سفارش ثبت‌شده خودم را پیگیری کنم؟",
    answer:
      "از بخش پیگیری سفارش می‌توانی اطلاعات سفارش را وارد کنی و وضعیت آن را بررسی کنی.",
  },
];

function FAQItem({ question, answer }: { question: string; answer: string }) {
  return (
    <details className="group rounded-2xl border border-border bg-card/40 transition-colors open:border-cyan-500/25 open:bg-card/70">
      <summary className="flex cursor-pointer list-none items-center justify-between gap-4 p-5 text-right focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-cyan-500 sm:px-6">
        <span className="text-sm font-bold leading-7 text-foreground">
          {question}
        </span>

        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-white/[0.04] text-muted transition-transform duration-200 group-open:rotate-180 group-open:text-cyan-400">
          <ChevronDown className="h-4 w-4" />
        </span>
      </summary>

      <div className="px-5 pb-5 sm:px-6">
        <div className="border-t border-border pt-4">
          <p className="text-sm leading-8 text-muted">{answer}</p>
        </div>
      </div>
    </details>
  );
}

// --------------------------------------------------
// Main Page
// --------------------------------------------------

export default function AboutUsPage() {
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
        className="w-full pb-20"
      >
        <div className="mx-auto w-full max-w-6xl px-4 sm:px-6 lg:px-8">
          {/* ====================================== */}
          {/* Hero */}
          {/* ====================================== */}

          <header className="relative overflow-hidden rounded-3xl border border-cyan-500/15 bg-gradient-to-br from-[#101A32] via-[#0B1224] to-[#080D19] px-5 py-10 sm:px-9 sm:py-14 lg:px-12 lg:py-16">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -left-24 -top-20 h-80 w-80 rounded-full bg-cyan-500/[0.08] blur-[100px]"
            />

            <div
              aria-hidden="true"
              className="pointer-events-none absolute -bottom-36 right-1/3 h-72 w-72 rounded-full bg-violet-500/[0.06] blur-[100px]"
            />

            <div className="relative grid items-center gap-10 lg:grid-cols-[minmax(0,1fr)_300px]">
              <div>
                <div className="inline-flex items-center gap-2 rounded-full border border-cyan-500/20 bg-cyan-500/[0.08] px-3 py-1.5 text-xs font-bold text-cyan-400">
                  <Sparkles className="h-3.5 w-3.5" />
                  داستان {SITE_BRAND}
                </div>

                <h1 className="mt-6 max-w-3xl text-3xl font-black leading-[1.5] tracking-tight text-white sm:text-4xl lg:text-5xl">
                  قابی که
                  <span className="text-cyan-400"> انتخاب توست</span>
                </h1>

                <p className="mt-6 max-w-2xl text-sm leading-8 text-[#A7B0C4] sm:text-base">
                  در {SITE_BRAND} قرار نیست فقط از بین چند قاب معمولی انتخاب
                  کنی. می‌توانی مدل گوشی‌ات را مشخص کنی، طرح موردعلاقه‌ات را
                  انتخاب یا طراحی کنی و قبل از سفارش، نتیجه را روی قاب ببینی.
                </p>

                <div className="mt-8 flex flex-wrap gap-3">
                  <Link
                    href="/create"
                    className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-cyan-500 px-5 py-3 text-sm font-bold text-black transition hover:bg-cyan-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300"
                  >
                    طراحی قاب من
                    <ArrowLeft className="h-4 w-4" />
                  </Link>

                  <Link
                    href="/tracking"
                    className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl border border-white/10 bg-white/[0.04] px-5 py-3 text-sm font-bold text-white transition hover:border-white/20 hover:bg-white/[0.08]"
                  >
                    پیگیری سفارش
                    <Search className="h-4 w-4" />
                  </Link>
                </div>
              </div>

              {/* Decorative Design Visual */}

              <div className="relative mx-auto hidden w-full max-w-[260px] lg:block">
                <div className="absolute inset-5 rounded-full bg-cyan-500/10 blur-3xl" />

                <div className="relative mx-auto w-[190px] rotate-[-7deg] rounded-[2.4rem] border border-white/15 bg-[#151D31] p-2.5 shadow-2xl shadow-black/40">
                  <div className="relative overflow-hidden rounded-[1.9rem] border border-white/10 bg-gradient-to-br from-[#172D45] via-[#11394A] to-[#171B39] p-4">
                    <div className="absolute -right-10 top-4 h-32 w-32 rounded-full border border-cyan-300/20" />

                    <div className="absolute -left-8 bottom-4 h-28 w-28 rounded-full bg-cyan-400/15 blur-xl" />

                    <div className="relative flex h-[285px] flex-col justify-between">
                      <div className="flex items-center justify-between">
                        <span className="rounded-full border border-white/15 bg-white/10 px-2.5 py-1 text-[8px] font-semibold text-white/70">
                          CUSTOM DESIGN
                        </span>

                        <Sparkles className="h-4 w-4 text-cyan-300" />
                      </div>

                      <div className="text-center">
                        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl border border-cyan-300/20 bg-cyan-300/10 text-cyan-200">
                          <WandSparkles className="h-8 w-8" />
                        </div>

                        <p className="mt-5 text-xl font-black text-white">
                          YOUR
                        </p>

                        <p className="text-2xl font-black tracking-widest text-cyan-300">
                          STYLE
                        </p>

                        <div className="mx-auto mt-4 h-px w-12 bg-cyan-300/50" />

                        <p className="mt-3 text-[9px] tracking-wide text-white/55">
                          MADE TO EXPRESS YOU
                        </p>
                      </div>

                      <div className="flex items-center justify-between text-[9px] text-white/45">
                        <span>{SITE_BRAND}</span>
                        <span>01 / 01</span>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="absolute -bottom-4 -right-4 flex items-center gap-2 rounded-xl border border-white/10 bg-[#151D31] px-3 py-2.5 shadow-xl">
                  <Eye className="h-4 w-4 text-cyan-400" />

                  <span className="text-[10px] font-semibold text-white">
                    پیش‌نمایش طرح
                  </span>
                </div>

                <div className="absolute -left-5 top-12 flex items-center gap-2 rounded-xl border border-white/10 bg-[#151D31] px-3 py-2.5 shadow-xl">
                  <Palette className="h-4 w-4 text-violet-400" />

                  <span className="text-[10px] font-semibold text-white">
                    طراحی اختصاصی
                  </span>
                </div>
              </div>
            </div>
          </header>

          {/* ====================================== */}
          {/* About */}
          {/* ====================================== */}

          <section className="mt-16 sm:mt-20">
            <div className="grid gap-8 lg:grid-cols-[0.85fr_1.15fr] lg:gap-16">
              <div>
                <p className="text-xs font-bold text-cyan-400">
                  ما چه کار می‌کنیم؟
                </p>

                <h2 className="mt-3 text-2xl font-black leading-relaxed text-foreground sm:text-3xl">
                  فراتر از یک قاب ساده
                </h2>
              </div>

              <div className="space-y-5 text-sm leading-9 text-muted sm:text-base">
                <p>
                  {SITE_BRAND} با یک ایده ساده شکل گرفته است: قاب گوشی می‌تواند
                  بخشی از سلیقه و شخصیت هر فرد باشد، نه فقط وسیله‌ای برای
                  پوشاندن گوشی.
                </p>

                <p>
                  به همین دلیل، تجربه خرید را از انتخاب یک محصول آماده فراتر
                  برده‌ایم. در این فروشگاه می‌توانی برند و مدل گوشی را انتخاب
                  کنی، از طرح‌های موجود الهام بگیری یا طراحی خودت را بسازی.
                </p>

                <p>
                  هدف ما فراهم کردن مسیری روشن از انتخاب و طراحی تا پیش‌نمایش،
                  ثبت سفارش، چاپ و ارسال است؛ مسیری که در آن پیش از سفارش، تصویر
                  واضح‌تری از محصول نهایی داشته باشی.
                </p>
              </div>
            </div>
          </section>

          {/* ====================================== */}
          {/* Features */}
          {/* ====================================== */}

          <section className="mt-16 sm:mt-20">
            <SectionHeading
              eyebrow="تجربه شاپ قاب"
              title="از انتخاب مدل تا رسیدن قاب به دست تو"
              description="امکانات فروشگاه با هدف ساده‌تر شدن انتخاب و طراحی قاب در کنار هم قرار گرفته‌اند."
            />

            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {FEATURES.map((feature, index) => (
                <FeatureCard
                  key={feature.title}
                  feature={feature}
                  index={index}
                />
              ))}
            </div>
          </section>

          {/* ====================================== */}
          {/* Design Options */}
          {/* ====================================== */}

          <section className="mt-16 sm:mt-20">
            <SectionHeading
              eyebrow="انتخاب با توست"
              title="دو مسیر برای رسیدن به قاب دلخواهت"
              description="می‌توانی سریع‌تر از یک طرح آماده شروع کنی یا برای ساختن یک طرح شخصی وقت بگذاری."
              align="center"
            />

            <div className="grid gap-5 md:grid-cols-2">
              <DesignTypeCard
                icon={<Layers3 className="h-6 w-6" />}
                label="ساده و سریع"
                title="استفاده از طرح‌های آماده"
                description="از میان طرح‌های موجود، گزینه‌ای را که با سلیقه‌ات هماهنگ است انتخاب کن و برای مدل گوشی خودت سفارش بده."
                points={[
                  "انتخاب از میان طرح‌های موجود",
                  "انتخاب برند و مدل گوشی",
                  "بررسی پیش‌نمایش قاب",
                ]}
                href="/create"
                action="مشاهده و انتخاب طرح"
              />

              <DesignTypeCard
                icon={<WandSparkles className="h-6 w-6" />}
                label="شخصی‌سازی بیشتر"
                title="طراحی قاب اختصاصی"
                description="به‌جای انتخاب یک طرح آماده، ایده خودت را دنبال کن و ظاهر قابی را بساز که با سلیقه‌ات هماهنگ‌تر است."
                points={[
                  "ساخت طرح مطابق سلیقه شخصی",
                  "انتخاب مدل گوشی",
                  "مشاهده نتیجه طراحی پیش از سفارش",
                ]}
                href="/create"
                action="شروع طراحی اختصاصی"
                featured
              />
            </div>
          </section>

          {/* ====================================== */}
          {/* Process */}
          {/* ====================================== */}

          <section className="mt-16 overflow-hidden rounded-3xl border border-border bg-[#0B1020] p-5 sm:mt-20 sm:p-8 lg:p-10">
            <SectionHeading
              eyebrow="مسیر سفارش"
              title="سفارش قاب چطور انجام می‌شود؟"
              description="از اولین انتخاب تا تحویل سفارش، مراحل کلی به این شکل است."
            />

            <div
              dir="rtl"
              className="grid grid-flow-row gap-8 sm:grid-cols-2 lg:grid-cols-4 lg:gap-6"
            >
              {PROCESS_STEPS.map((step, index) => (
                <ProcessCard key={step.number} step={step} index={index} />
              ))}
            </div>

            <div className="mt-9 border-t border-white/[0.07] pt-6">
              <p className="flex items-start gap-2 text-xs leading-7 text-[#929DB3]">
                <ShieldCheck className="mt-1 h-4 w-4 shrink-0 text-cyan-400" />
                پیش از ثبت سفارش، مدل گوشی و پیش‌نمایش طرح را با دقت بررسی کن تا
                انتخابت با محصول موردنظرت هماهنگ باشد.
              </p>
            </div>
          </section>

          {/* ====================================== */}
          {/* Philosophy */}
          {/* ====================================== */}

          <section className="mt-16 sm:mt-20">
            <SectionHeading
              eyebrow="نگاه ما"
              title="چند اصل که تجربه خرید را شکل می‌دهند"
              description="ما می‌خواهیم انتخاب و سفارش قاب، فرایندی قابل‌فهم و شفاف باشد."
            />

            <div className="grid gap-4 md:grid-cols-3">
              <div className="rounded-2xl border border-border bg-card/30 p-5 sm:p-6">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-cyan-500/10 text-cyan-400">
                  <Eye className="h-5 w-5" />
                </div>

                <h3 className="mt-5 font-bold text-foreground">
                  قبل از خرید ببین
                </h3>

                <p className="mt-3 text-sm leading-7 text-muted">
                  پیش‌نمایش طراحی کمک می‌کند انتخابت را پیش از ثبت سفارش بررسی
                  کنی.
                </p>
              </div>

              <div className="rounded-2xl border border-border bg-card/30 p-5 sm:p-6">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-violet-500/10 text-violet-400">
                  <Palette className="h-5 w-5" />
                </div>

                <h3 className="mt-5 font-bold text-foreground">
                  انتخاب، مطابق سلیقه تو
                </h3>

                <p className="mt-3 text-sm leading-7 text-muted">
                  از طرح‌های آماده استفاده کن یا مسیر طراحی شخصی خودت را پیش
                  ببر.
                </p>
              </div>

              <div className="rounded-2xl border border-border bg-card/30 p-5 sm:p-6">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-500/10 text-emerald-400">
                  <Search className="h-5 w-5" />
                </div>

                <h3 className="mt-5 font-bold text-foreground">
                  پیگیری روشن‌تر
                </h3>

                <p className="mt-3 text-sm leading-7 text-muted">
                  بعد از ثبت سفارش، مسیر پیگیری سفارش نیز در دسترس تو قرار دارد.
                </p>
              </div>
            </div>
          </section>

          {/* ====================================== */}
          {/* FAQ */}
          {/* ====================================== */}

          <section className="mt-16 sm:mt-20">
            <SectionHeading
              eyebrow="پرسش‌های متداول"
              title="ممکن است این سؤال‌ها برایت پیش آمده باشد"
              description="پاسخ چند پرسش رایج درباره طراحی و سفارش قاب در شاپ قاب."
            />

            <div className="space-y-3">
              {FAQS.map((faq) => (
                <FAQItem
                  key={faq.question}
                  question={faq.question}
                  answer={faq.answer}
                />
              ))}
            </div>
          </section>

          {/* ====================================== */}
          {/* Final CTA */}
          {/* ====================================== */}

          <section className="relative mt-16 overflow-hidden rounded-3xl border border-cyan-500/20 bg-gradient-to-l from-[#123343] via-[#101D32] to-[#0B1020] px-5 py-10 text-center sm:mt-20 sm:px-10 sm:py-14">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -left-20 -top-20 h-64 w-64 rounded-full bg-cyan-400/[0.08] blur-[90px]"
            />

            <div className="relative">
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl border border-cyan-300/20 bg-cyan-300/10 text-cyan-300">
                <Sparkles className="h-7 w-7" />
              </div>

              <h2 className="mt-6 text-2xl font-black text-white sm:text-3xl">
                وقتشه قاب خودت رو بسازی
              </h2>

              <p className="mx-auto mt-4 max-w-xl text-sm leading-8 text-[#A7B0C4]">
                مدل گوشی‌ات را انتخاب کن، از طرح‌های موجود الهام بگیر یا طراحی
                اختصاصی خودت را شروع کن.
              </p>

              <div className="mt-8 flex flex-wrap justify-center gap-3">
                <Link
                  href="/create"
                  className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-cyan-500 px-6 py-3 text-sm font-black text-black transition hover:bg-cyan-400"
                >
                  شروع طراحی قاب
                  <ArrowLeft className="h-4 w-4" />
                </Link>

                <Link
                  href="/contact"
                  className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl border border-white/10 bg-white/[0.04] px-6 py-3 text-sm font-bold text-white transition hover:border-white/20 hover:bg-white/[0.08]"
                >
                  ارتباط با ما
                  <ArrowUpLeft className="h-4 w-4" />
                </Link>
              </div>
            </div>
          </section>
        </div>
      </PageShell>
    </main>
  );
}

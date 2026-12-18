import type { ReactNode } from "react";
import Link from "next/link";

import {
  ArrowLeft,
  ArrowUpLeft,
  CheckCircle2,
  ChevronDown,
  Clock3,
  Eye,
  Layers3,
  MessageCircle,
  Package,
  Palette,
  Search,
  ShieldCheck,
  Smartphone,
  Truck,
  WandSparkles,
} from "lucide-react";

import PageShell from "@/app/components/seo/PageShell";
import JsonLd from "@/app/components/seo/JsonLd";

import { createPageMetadata } from "@/lib/seo/metadata";
import { faqPageJsonLd } from "@/lib/seo/jsonld";

import { SITE_BRAND, SITE_WHATSAPP_URL } from "@/lib/seo/site";

// --------------------------------------------------
// SEO
// --------------------------------------------------

const PATH = "/faq";
const TITLE = "سوالات متداول";

const DESCRIPTION =
  "پاسخ به پرسش‌های متداول شاپ قاب درباره طراحی قاب موبایل، طرح‌های آماده، پیش‌نمایش، چاپ، ارسال، مرجوعی و پیگیری سفارش.";

export const metadata = createPageMetadata({
  title: TITLE,
  description: DESCRIPTION,
  path: PATH,
  keywords: [
    "سوالات متداول شاپ قاب",
    "راهنمای خرید قاب موبایل",
    "طراحی قاب گوشی",
    "چاپ قاب اختصاصی",
    "زمان چاپ قاب",
    "پیگیری سفارش قاب",
    "شرایط مرجوعی قاب",
  ],
});

// --------------------------------------------------
// FAQ Data
// --------------------------------------------------

type FAQItem = {
  question: string;
  answer: string;
};

type FAQSection = {
  id: string;
  title: string;
  description: string;
  icon: ReactNode;
  items: FAQItem[];
};

const FAQ_SECTIONS: FAQSection[] = [
  {
    id: "design",
    title: "طراحی و انتخاب قاب",
    description: "هر چیزی که درباره انتخاب مدل گوشی و طراحی قاب باید بدانی.",
    icon: <Palette className="h-5 w-5" />,
    items: [
      {
        question: "چطور قاب اختصاصی طراحی کنم؟",
        answer:
          "ابتدا برند و مدل گوشی را انتخاب کن. سپس می‌توانی متن یا طرح موردنظرت را در محیط طراحی اضافه کنی، نتیجه را در پیش‌نمایش ببینی و پس از بررسی، سفارش را ثبت کنی.",
      },
      {
        question: "آیا می‌توانم از طرح‌های آماده استفاده کنم؟",
        answer:
          "بله. می‌توانی از میان طرح‌های آماده فروشگاه انتخاب کنی و در صورت فراهم بودن امکان ویرایش، آن را مطابق سلیقه خودت تغییر بدهی.",
      },
      {
        question: "آیا قبل از سفارش می‌توانم ظاهر قاب را ببینم؟",
        answer:
          "بله. پیش‌نمایش طراحی به تو کمک می‌کند قبل از ثبت سفارش، ظاهر طرح را روی قاب بررسی کنی.",
      },
      {
        question: "چطور مطمئن شوم مدل گوشی را درست انتخاب کرده‌ام؟",
        answer:
          "هنگام طراحی، برند و مدل دقیق گوشی خودت را انتخاب کن. پیش از ثبت سفارش هم مشخصات نمایش‌داده‌شده را دوباره بررسی کن تا قاب متناسب با دستگاهت انتخاب شود.",
      },
    ],
  },
  {
    id: "printing",
    title: "چاپ و ارسال سفارش",
    description: "پاسخ پرسش‌های مربوط به آماده‌سازی، چاپ و ارسال قاب.",
    icon: <Package className="h-5 w-5" />,
    items: [
      {
        question: "چاپ قاب چقدر طول می‌کشد؟",
        answer:
          "پس از تأیید طرح، چاپ معمولاً یک تا سه روز کاری زمان می‌برد. زمان دقیق آماده شدن سفارش ممکن است با توجه به شرایط سفارش متفاوت باشد. وضعیت سفارش را می‌توانی از صفحه پیگیری بررسی کنی.",
      },
      {
        question: "ارسال به کدام شهرها انجام می‌شود؟",
        answer:
          "سفارش‌ها به سراسر ایران ارسال می‌شوند. هزینه و اطلاعات مربوط به ارسال هنگام تکمیل سفارش نمایش داده می‌شود.",
      },
      {
        question: "چطور سفارش خودم را پیگیری کنم؟",
        answer:
          "وارد صفحه پیگیری سفارش شو و کد سفارش خودت را وارد کن تا بتوانی وضعیت سفارش و مراحل آماده‌سازی و ارسال آن را بررسی کنی.",
      },
    ],
  },
  {
    id: "payment",
    title: "پرداخت و بازگشت سفارش",
    description: "اطلاعات مربوط به پرداخت، پیگیری و شرایط بازگشت کالا.",
    icon: <ShieldCheck className="h-5 w-5" />,
    items: [
      {
        question: "چه روش‌هایی برای پرداخت وجود دارد؟",
        answer:
          "روش‌های پرداخت فعال در صفحه تکمیل سفارش نمایش داده می‌شوند. می‌توانی پس از بررسی مبلغ و اطلاعات سفارش، روش موردنظر را انتخاب کنی.",
      },
      {
        question: "اگر قاب مطابق انتظارم نباشد چه می‌شود؟",
        answer:
          "تا ۷ روز پس از تحویل می‌توانی درخواست بازگشت ثبت کنی. بررسی درخواست و شرایط پذیرش آن مطابق قوانین و شرایط فروشگاه انجام می‌شود.",
      },
      {
        question: "اگر در ثبت سفارش یا پرداخت مشکلی پیش بیاید چه کار کنم؟",
        answer:
          "ابتدا وضعیت سفارش را در صفحه پیگیری بررسی کن. اگر مشکل برطرف نشد، با پشتیبانی فروشگاه از طریق واتساپ یا صفحه تماس با ما ارتباط بگیر و کد سفارش را اعلام کن.",
      },
    ],
  },
];

// برای اطمینان از اینکه تمام پرسش‌های Schema دقیقاً در صفحه هم نمایش داده می‌شوند.
const faqItems = FAQ_SECTIONS.flatMap((section) => section.items);

// --------------------------------------------------
// Shared Section Heading
// --------------------------------------------------

function SectionHeading({
  eyebrow,
  title,
  description,
}: {
  eyebrow: string;
  title: string;
  description: string;
}) {
  return (
    <div className="max-w-2xl text-right">
      <p className="text-xs font-bold tracking-wide text-cyan-400">{eyebrow}</p>

      <h2 className="mt-3 text-2xl font-black leading-relaxed text-foreground sm:text-3xl">
        {title}
      </h2>

      <p className="mt-3 text-sm leading-8 text-muted">{description}</p>
    </div>
  );
}

// --------------------------------------------------
// 3D Hero Visual
// --------------------------------------------------

function ThreeDCaseVisual() {
  return (
    <div
      className="relative mx-auto flex h-[330px] w-full max-w-[330px] items-center justify-center sm:h-[390px] lg:h-[420px]"
      style={{ perspective: "1100px" }}
      aria-hidden="true"
    >
      {/* Background Glow */}

      <div className="absolute h-56 w-56 rounded-full bg-cyan-500/[0.12] blur-[70px] sm:h-72 sm:w-72" />

      <div className="absolute inset-5 rounded-full border border-cyan-400/[0.08]" />

      <div className="absolute inset-10 rounded-full border border-violet-400/[0.08]" />

      {/* Floating Back Layer */}

      <div
        className="absolute h-[275px] w-[155px] rounded-[2.5rem] border border-violet-300/20 bg-gradient-to-br from-violet-500/25 to-cyan-500/10 shadow-[0_20px_70px_rgba(70,80,200,0.12)]"
        style={{
          transform:
            "translateX(-22px) translateY(-10px) translateZ(-30px) rotateY(-24deg) rotateX(8deg) rotateZ(-12deg)",
        }}
      />

      {/* Main Phone Case */}

      <div
        className="group relative h-[285px] w-[165px] rounded-[2.65rem] border border-white/20 bg-gradient-to-br from-[#33485D] via-[#162A40] to-[#0A1426] p-[7px] shadow-[20px_35px_80px_rgba(0,0,0,0.5)] transition-transform duration-700 ease-out hover:scale-[1.035]"
        style={{
          transform:
            "translateY(-4px) translateZ(30px) rotateY(-19deg) rotateX(8deg) rotateZ(-5deg)",
          transformStyle: "preserve-3d",
        }}
      >
        {/* Edge Highlight */}

        <div className="absolute -left-[3px] top-16 h-12 w-[3px] rounded-l-full bg-cyan-200/30" />

        <div className="absolute -right-[3px] top-24 h-16 w-[3px] rounded-r-full bg-white/15" />

        {/* Inner Case */}

        <div className="relative h-full overflow-hidden rounded-[2.2rem] border border-white/[0.12] bg-gradient-to-br from-[#19384A] via-[#10243B] to-[#171D39]">
          {/* Decorative Circles */}

          <div className="absolute -right-10 top-12 h-36 w-36 rounded-full border border-cyan-300/20" />

          <div className="absolute -right-4 top-20 h-24 w-24 rounded-full border border-cyan-300/10" />

          <div className="absolute -left-12 bottom-0 h-36 w-36 rounded-full bg-violet-500/20 blur-2xl" />

          <div className="absolute right-8 top-36 h-20 w-20 rounded-full bg-cyan-400/15 blur-2xl" />

          {/* Camera Area */}

          <div className="absolute right-3 top-3 flex h-[70px] w-[65px] items-center justify-center rounded-[1.2rem] border border-white/15 bg-[#111B2B]/80 shadow-lg">
            <div className="grid grid-cols-2 gap-2">
              {[0, 1, 2, 3].map((camera) => (
                <span
                  key={camera}
                  className="h-5 w-5 rounded-full border border-cyan-200/20 bg-gradient-to-br from-[#29485A] to-[#071421] shadow-inner"
                />
              ))}
            </div>
          </div>

          {/* Artwork */}

          <div className="absolute inset-x-0 bottom-10 top-28 flex flex-col items-center justify-center">
            <WandSparkles className="h-9 w-9 text-cyan-200/90" />

            <p className="mt-5 text-2xl font-black tracking-[0.16em] text-white">
              YOUR
            </p>

            <p className="text-xl font-black tracking-[0.2em] text-cyan-300">
              STYLE
            </p>

            <div className="mt-4 h-px w-9 bg-cyan-300/60" />

            <p className="mt-3 text-[8px] tracking-[0.25em] text-white/50">
              MAKE IT YOURS
            </p>
          </div>

          {/* Bottom Label */}

          <span className="absolute bottom-4 left-0 right-0 text-center text-[8px] font-bold tracking-[0.3em] text-white/35">
            SHOPGHAB
          </span>
        </div>
      </div>

      {/* Floating Preview Tag */}

      <div
        className="absolute bottom-8 right-0 flex items-center gap-2 rounded-xl border border-white/10 bg-[#111C2E]/95 px-3 py-2.5 shadow-xl shadow-black/30 backdrop-blur-md"
        style={{ transform: "translateZ(65px)" }}
      >
        <Eye className="h-4 w-4 text-cyan-400" />

        <span className="text-[10px] font-bold text-white">
          پیش‌نمایش طراحی
        </span>
      </div>

      {/* Floating Design Tag */}

      <div
        className="absolute left-0 top-12 flex items-center gap-2 rounded-xl border border-white/10 bg-[#111C2E]/95 px-3 py-2.5 shadow-xl shadow-black/30 backdrop-blur-md"
        style={{ transform: "translateZ(80px)" }}
      >
        <Palette className="h-4 w-4 text-violet-400" />

        <span className="text-[10px] font-bold text-white">طراحی اختصاصی</span>
      </div>

      {/* Small Floating Particles */}

      <span className="absolute right-10 top-12 h-2 w-2 rounded-full bg-cyan-300 shadow-[0_0_18px_rgba(103,232,249,0.8)]" />

      <span className="absolute bottom-16 left-10 h-1.5 w-1.5 rounded-full bg-violet-300 shadow-[0_0_16px_rgba(196,181,253,0.8)]" />
    </div>
  );
}

// --------------------------------------------------
// FAQ Accordion
// --------------------------------------------------

function FAQItem({ question, answer, index }: FAQItem & { index: number }) {
  return (
    <details className="group relative overflow-hidden rounded-2xl border border-border bg-card/40 transition-all duration-300 hover:-translate-y-0.5 hover:border-cyan-500/25 hover:bg-card/70 open:border-cyan-500/25 open:bg-card/70 open:shadow-[0_12px_35px_rgba(0,0,0,0.16)]">
      <summary className="flex cursor-pointer list-none items-center gap-4 px-4 py-5 text-right sm:px-5 [&::-webkit-details-marker]:hidden">
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-white/[0.06] bg-white/[0.035] text-xs font-black text-cyan-400/70 transition-colors group-open:border-cyan-500/20 group-open:bg-cyan-500/10 group-open:text-cyan-400">
          {String(index + 1).padStart(2, "0")}
        </span>

        <span className="min-w-0 flex-1 text-sm font-bold leading-7 text-foreground sm:text-base">
          {question}
        </span>

        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white/[0.04] text-muted transition-all duration-300 group-open:rotate-180 group-open:bg-cyan-500/10 group-open:text-cyan-400">
          <ChevronDown className="h-4 w-4" />
        </span>
      </summary>

      <div className="px-4 pb-5 sm:px-5">
        <div className="mr-13 border-r border-cyan-500/20 pr-4 sm:pr-5">
          <p className="text-sm leading-8 text-muted">{answer}</p>
        </div>
      </div>
    </details>
  );
}

// --------------------------------------------------
// FAQ Category
// --------------------------------------------------

function FAQCategory({
  section,
  categoryIndex,
}: {
  section: FAQSection;
  categoryIndex: number;
}) {
  return (
    <section
      id={section.id}
      aria-labelledby={`${section.id}-heading`}
      className="scroll-mt-[8.75rem]"
    >
      <div className="mb-5 flex items-start gap-3">
        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-cyan-500/15 bg-cyan-500/[0.07] text-cyan-400">
          {section.icon}
        </div>

        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <h2
              id={`${section.id}-heading`}
              className="text-lg font-black text-foreground"
            >
              {section.title}
            </h2>

            <span className="rounded-full bg-white/[0.04] px-2 py-1 text-[10px] font-semibold text-muted">
              {section.items.length} پرسش
            </span>
          </div>

          <p className="mt-1 text-xs leading-6 text-muted">
            {section.description}
          </p>
        </div>
      </div>

      <div className="space-y-3">
        {section.items.map((item, index) => (
          <FAQItem
            key={item.question}
            question={item.question}
            answer={item.answer}
            index={
              categoryIndex +
              FAQ_SECTIONS.slice(0, FAQ_SECTIONS.indexOf(section)).reduce(
                (total, previous) => total + previous.items.length,
                0,
              ) +
              index
            }
          />
        ))}
      </div>
    </section>
  );
}

// --------------------------------------------------
// Main Page
// --------------------------------------------------

export default function FaqPage() {
  return (
    <main
      id="main"
      tabIndex={-1}
      dir="rtl"
      className="min-h-screen bg-background pt-[7.75rem] xl:pt-[8.5rem] text-foreground outline-none"
    >
      <JsonLd data={faqPageJsonLd(faqItems)} />

      <PageShell
        currentPath={PATH}
        containerClassName="w-full"
        className="w-full pb-20"
      >
        <div className="mx-auto w-full max-w-6xl px-4 sm:px-6 lg:px-8">
          {/* ====================================== */}
          {/* Hero */}
          {/* ====================================== */}

          <header className="relative overflow-hidden rounded-3xl border border-cyan-500/15 bg-gradient-to-br from-[#101A32] via-[#0B1224] to-[#080D19] px-5 py-8 sm:px-8 sm:py-10 lg:px-11 lg:py-12">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -left-20 -top-20 h-72 w-72 rounded-full bg-cyan-500/[0.09] blur-[90px]"
            />

            <div
              aria-hidden="true"
              className="pointer-events-none absolute bottom-0 right-1/3 h-56 w-56 rounded-full bg-violet-500/[0.07] blur-[90px]"
            />

            <div className="relative grid items-center gap-5 lg:grid-cols-[minmax(0,1fr)_350px] lg:gap-8">
              <div className="min-w-0">
                <div className="inline-flex items-center gap-2 rounded-full border border-cyan-500/20 bg-cyan-500/[0.08] px-3 py-1.5 text-xs font-bold text-cyan-400">
                  <MessageCircle className="h-3.5 w-3.5" />
                  راهنمای {SITE_BRAND}
                </div>

                <h1 className="mt-6 text-3xl font-black leading-relaxed tracking-tight text-white sm:text-4xl lg:text-5xl">
                  هر سؤالی داری،
                  <span className="block text-cyan-400">جوابش اینجاست.</span>
                </h1>

                <p className="mt-5 max-w-xl text-sm leading-8 text-[#A7B0C4] sm:text-base">
                  از طراحی قاب اختصاصی و انتخاب طرح آماده تا چاپ، ارسال و پیگیری
                  سفارش؛ پاسخ پرسش‌های رایج را اینجا پیدا کن.
                </p>

                <div className="mt-7 flex flex-wrap gap-3">
                  <Link
                    href="#design"
                    className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-cyan-500 px-5 py-3 text-sm font-bold text-black transition hover:bg-cyan-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300"
                  >
                    مشاهده پرسش‌ها
                    <ArrowLeft className="h-4 w-4" />
                  </Link>

                  <Link
                    href="/contact"
                    className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-white/10 bg-white/[0.04] px-5 py-3 text-sm font-bold text-white transition hover:border-white/20 hover:bg-white/[0.08]"
                  >
                    ارتباط با پشتیبانی
                    <ArrowUpLeft className="h-4 w-4" />
                  </Link>
                </div>

                <div className="mt-8 flex flex-wrap gap-x-5 gap-y-3 text-xs text-[#9AA8BD]">
                  <span className="inline-flex items-center gap-2">
                    <CheckCircle2 className="h-4 w-4 text-cyan-400" />
                    راهنمای طراحی
                  </span>

                  <span className="inline-flex items-center gap-2">
                    <CheckCircle2 className="h-4 w-4 text-cyan-400" />
                    اطلاعات سفارش
                  </span>

                  <span className="inline-flex items-center gap-2">
                    <CheckCircle2 className="h-4 w-4 text-cyan-400" />
                    پرداخت و ارسال
                  </span>
                </div>
              </div>

              {/* 3D Visual */}

              <div className="mx-auto w-full max-w-[350px]">
                <ThreeDCaseVisual />
              </div>
            </div>
          </header>

          {/* ====================================== */}
          {/* Quick Guide */}
          {/* ====================================== */}

          <section className="mt-12">
            <div className="mb-5">
              <p className="text-xs font-bold text-cyan-400">راهنمای سریع</p>

              <h2 className="mt-2 text-xl font-black text-foreground">
                دنبال چه اطلاعاتی هستی؟
              </h2>
            </div>

            <div className="grid gap-3 sm:grid-cols-3">
              {FAQ_SECTIONS.map((section) => (
                <Link
                  key={section.id}
                  href={`#${section.id}`}
                  className="group ..."
                >
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-cyan-500/10 text-cyan-400 transition-transform group-hover:scale-105">
                    {section.icon}
                  </span>

                  <span className="min-w-0 flex-1">
                    <span className="block text-sm font-bold text-foreground">
                      {section.title}
                    </span>

                    <span className="mt-1 block text-xs text-muted">
                      {section.items.length} پرسش و پاسخ
                    </span>
                  </span>

                  <ArrowLeft className="h-4 w-4 shrink-0 text-muted transition-transform group-hover:-translate-x-1 group-hover:text-cyan-400" />
                </Link>
              ))}
            </div>
          </section>

          {/* ====================================== */}
          {/* FAQ Sections */}
          {/* ====================================== */}

          <section className="mt-16">
            <div className="mb-9">
              <p className="text-xs font-bold text-cyan-400">پرسش و پاسخ</p>

              <h2 className="mt-2 text-2xl font-black text-foreground sm:text-3xl">
                سؤالات متداول
              </h2>

              <p className="mt-3 text-sm leading-7 text-muted">
                موضوع موردنظرت را انتخاب کن و برای دیدن پاسخ، روی سؤال کلیک کن.
              </p>
            </div>

            <div className="space-y-12">
              {FAQ_SECTIONS.map((section, categoryIndex) => (
                <FAQCategory
                  key={section.id}
                  section={section}
                  categoryIndex={categoryIndex + 1}
                />
              ))}
            </div>
          </section>

          {/* ====================================== */}
          {/* Process Highlight */}
          {/* ====================================== */}

          <section className="mt-16 overflow-hidden rounded-3xl border border-border bg-[#0B1020] p-5 sm:p-8">
            <div className="grid items-center gap-7 md:grid-cols-[minmax(0,1fr)_auto]">
              <div>
                <div className="inline-flex items-center gap-2 text-xs font-bold text-cyan-400">
                  <Layers3 className="h-4 w-4" />
                  مسیر ساده سفارش
                </div>

                <h2 className="mt-3 text-xl font-black leading-relaxed text-white sm:text-2xl">
                  از ایده تا قاب اختصاصی
                </h2>

                <p className="mt-3 max-w-xl text-sm leading-8 text-muted">
                  مدل گوشی را انتخاب کن، طرح دلخواهت را بساز یا از طرح‌های آماده
                  شروع کن، پیش‌نمایش را بررسی کن و سفارش خودت را ثبت کن.
                </p>
              </div>

              <Link
                href="/create"
                className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-cyan-500 px-6 py-3 text-sm font-black text-black transition hover:bg-cyan-400"
              >
                شروع طراحی قاب
                <ArrowLeft className="h-4 w-4" />
              </Link>
            </div>
          </section>

          {/* ====================================== */}
          {/* Support */}
          {/* ====================================== */}

          <section className="relative mt-8 overflow-hidden rounded-3xl border border-cyan-500/20 bg-gradient-to-l from-[#123343] via-[#101D32] to-[#0B1020] px-5 py-9 text-center sm:px-8 sm:py-12">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -left-20 -top-20 h-64 w-64 rounded-full bg-cyan-400/[0.08] blur-[90px]"
            />

            <div className="relative">
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl border border-cyan-300/20 bg-cyan-300/10 text-cyan-300">
                <MessageCircle className="h-6 w-6" />
              </div>

              <h2 className="mt-5 text-xl font-black text-white sm:text-2xl">
                هنوز جواب سؤالت رو پیدا نکردی؟
              </h2>

              <p className="mx-auto mt-3 max-w-lg text-sm leading-8 text-[#A7B0C4]">
                اگر پاسخ موردنظرت را پیدا نکردی، از طریق صفحه تماس با ما یا
                واتساپ با پشتیبانی ارتباط بگیر.
              </p>

              <div className="mt-7 flex flex-wrap justify-center gap-3">
                <Link
                  href="/contact"
                  className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-cyan-500 px-5 py-3 text-sm font-bold text-black transition hover:bg-cyan-400"
                >
                  تماس با ما
                  <ArrowLeft className="h-4 w-4" />
                </Link>

                <a
                  href={SITE_WHATSAPP_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-white/10 bg-white/[0.04] px-5 py-3 text-sm font-bold text-white transition hover:border-white/20 hover:bg-white/[0.08]"
                >
                  واتساپ
                  <MessageCircle className="h-4 w-4" />
                </a>
              </div>
            </div>
          </section>
        </div>
      </PageShell>
    </main>
  );
}

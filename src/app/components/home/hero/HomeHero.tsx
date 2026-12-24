import { ArrowRight } from "lucide-react";
import Image from "next/image";
import Link from "next/link";

import {
  HERO_CTAS,
  HERO_DESCRIPTION_LINES,
  HERO_HEADING_ACCENT,
  HERO_HEADING_LEAD,
} from "@/app/components/home/hero/hero.constants";
import { cn } from "@/lib/utils";

const LANDING_IMAGE = {
  src: "/images/landing-shopghab.jpg",
  width: 1024,
  height: 948,
  alt: "قاب‌های گل‌دار و قاب پرتره روی صحنه تیره، همراه با پنل بارگذاری طرح",
} as const;

type Props = {
  className?: string;
};

export default function HomeHero({ className }: Props) {
  return (
    <section
      className={cn(
        "relative overflow-hidden bg-[#080d18] text-white",
        "xl:rounded-3xl xl:border xl:border-border",
        className,
      )}
    >
      <div className="mx-auto grid w-full max-w-[90rem] items-center gap-5 px-5 py-6 sm:gap-6 sm:px-8 sm:py-8 xl:grid-cols-[minmax(0,28rem)_minmax(0,34rem)] xl:justify-center xl:gap-12 xl:px-12 xl:py-12">
        <div className="order-2 mx-auto w-full max-w-xl text-center xl:order-1 xl:mx-0 xl:max-w-none xl:text-start">
          <h1 className="font-black leading-[1.2] tracking-tight">
            <span className="block text-[1.85rem] sm:text-4xl xl:text-[2.75rem]">{HERO_HEADING_LEAD}</span>
            <span className="mt-1 block text-[2.05rem] text-[#2F6BFF] sm:text-5xl xl:text-[3.25rem]">
              {HERO_HEADING_ACCENT}
            </span>
          </h1>
          <p className="mx-auto mt-4 max-w-md text-sm leading-7 text-[#c5cedf] sm:text-base xl:mx-0">
            {HERO_DESCRIPTION_LINES[0]}
            <br />
            {HERO_DESCRIPTION_LINES[1]}
          </p>
          <div className="mt-6 flex w-full flex-col gap-3 sm:flex-row sm:justify-center xl:justify-start">
            <Link
              href={HERO_CTAS.primary.href}
              className="inline-flex h-14 w-full items-center justify-center gap-3 rounded-full bg-[#2F6BFF] px-6 text-base font-bold text-white shadow-[0_14px_40px_-12px_rgba(47,107,255,0.95)] transition hover:bg-[#3d78ff] xl:w-auto xl:min-w-56 xl:px-8"
            >
              {HERO_CTAS.primary.label}
              <ArrowRight className="h-5 w-5" aria-hidden />
            </Link>
            <Link
              href={HERO_CTAS.secondary.href}
              className="inline-flex h-14 w-full items-center justify-center rounded-full border border-white/25 bg-white/5 px-6 text-base font-bold text-white transition hover:bg-white/10 xl:w-auto xl:min-w-56 xl:px-8"
            >
              {HERO_CTAS.secondary.label}
            </Link>
          </div>
        </div>

        <div className="relative order-1 mx-auto aspect-[1024/948] w-full max-w-[26rem] sm:max-w-[30rem] xl:order-2 xl:max-w-none">
          <Image
            src={LANDING_IMAGE.src}
            alt={LANDING_IMAGE.alt}
            fill
            preload
            sizes="(min-width: 1280px) 34rem, (min-width: 640px) 28rem, 100vw"
            className="hero-landing-photo object-contain object-center"
          />
        </div>
      </div>
    </section>
  );
}

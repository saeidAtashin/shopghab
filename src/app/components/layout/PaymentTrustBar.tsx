import Image from "next/image";

const logoClass =
  "h-[1.125rem] w-[1.125rem] shrink-0 rounded-[4px] object-cover object-top";

export default function PaymentTrustBar() {
  return (
    <div className="site-chrome fixed inset-x-0 top-0 z-50 h-7 border-b border-white/[0.06] bg-[#0B1220]">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-l from-[#1e421f]/80 via-[#E7B15A] to-[#0100f6]/70"
      />
      <div
        dir="rtl"
        className="mx-auto flex h-full max-w-[90rem] items-center justify-center gap-2 px-3 text-[11px] font-medium text-[#F4F1E8] sm:gap-2.5 sm:text-xs"
      >
        <span>خرید اقساطی</span>
        <Image
          src="/payments/digipay.webp"
          alt="دیجی‌پی"
          width={36}
          height={36}
          className={logoClass}
        />
        <span aria-hidden="true" className="h-1 w-1 shrink-0 rounded-full bg-[#E7B15A]" />
        <Image
          src="/payments/torobpay.webp"
          alt="ترب‌پی"
          width={36}
          height={36}
          className={logoClass}
        />
      </div>
    </div>
  );
}

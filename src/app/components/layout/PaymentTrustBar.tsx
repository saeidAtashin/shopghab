import Image from "next/image";

const logoClass =
  "h-5 w-5 shrink-0 rounded-[5px] object-cover [object-view-box:inset(0_0_34%_0)] xl:h-6 xl:w-6";

type Props = {
  standardInstallment: string;
  samsungInstallment: string;
};

function MarqueeCopy({ standardInstallment, samsungInstallment }: Props) {
  return (
    <span className="inline-flex shrink-0 items-center gap-2 px-8 text-[11px] font-medium text-[#F4F1E8] xl:gap-3 xl:px-10 xl:text-sm">
      <span>خرید اقساطی با</span>
      <Image src="/payments/digipay.webp" alt="" width={36} height={36} className={logoClass} />
      <span>دیجی‌پی</span>
      <span>و</span>
      <Image src="/payments/torobpay.webp" alt="" width={36} height={36} className={logoClass} />
      <span>ترب‌پی</span>
      <span aria-hidden="true" className="h-1 w-1 shrink-0 rounded-full bg-[#E7B15A]" />
      <span>قیمت هر قاب در ۴ قسط</span>
      <span aria-hidden="true" className="h-1 w-1 shrink-0 rounded-full bg-[#E7B15A]" />
      <span>
        هر قسط{" "}
        <strong className="trust-installment font-bold text-[#E7B15A]">{standardInstallment}</strong>
      </span>
      <span aria-hidden="true" className="h-1 w-1 shrink-0 rounded-full bg-[#E7B15A]" />
      <span>
        قاب سامسونگ هر قسط{" "}
        <strong className="trust-installment font-bold text-[#E7B15A]">{samsungInstallment}</strong>
      </span>
    </span>
  );
}

export default function PaymentTrustBar({ standardInstallment, samsungInstallment }: Props) {
  return (
    <div className="trust-marquee site-chrome fixed inset-x-0 top-0 z-50 h-7 overflow-hidden border-b border-white/[0.06] bg-[#0B1220] xl:h-10">
      <div
        aria-hidden="true"
        className="trust-marquee-line pointer-events-none absolute inset-x-0 top-0 h-px animate-gradient bg-gradient-to-l from-[#0100f6]/70 via-[#E7B15A] to-[#1e421f]/80 bg-[length:200%_100%]"
      />
      <p className="sr-only">
        خرید اقساطی با دیجی‌پی و ترب‌پی. قیمت هر قاب در ۴ قسط. هر قسط {standardInstallment}. قاب
        سامسونگ هر قسط {samsungInstallment}.
      </p>
      <div dir="rtl" aria-hidden="true" className="trust-marquee-track flex h-full w-max items-center">
        <MarqueeCopy
          standardInstallment={standardInstallment}
          samsungInstallment={samsungInstallment}
        />
        <MarqueeCopy
          standardInstallment={standardInstallment}
          samsungInstallment={samsungInstallment}
        />
      </div>
    </div>
  );
}

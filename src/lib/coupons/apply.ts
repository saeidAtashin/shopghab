import { getReadyCaseById } from "@/lib/cases/ready.static";
import { getCartCount, getCartSubtotal } from "@/lib/shop/cart";
import type { CartLineItem } from "@/lib/shop/types";

import { normalizeCouponCode, type Coupon, type CouponsDocument } from "./schema";

export type CouponQuote = {
  code: string;
  subtotal: number;
  discountAmount: number;
  payable: number;
};

export type CouponContext = {
  phone: string;
  priorOrderCount: number;
  now?: Date;
};

export type CouponApplyResult = CouponQuote | { error: string };

export function couponApplyError(result: CouponApplyResult): result is { error: string } {
  return "error" in result;
}

export function findCouponByCode(doc: CouponsDocument, code: string): Coupon | undefined {
  const wanted = normalizeCouponCode(code);
  if (!wanted) return undefined;
  return doc.coupons.find((coupon) => coupon.code === wanted);
}

export function cartUnitPrices(items: CartLineItem[]): number[] {
  const units: number[] = [];
  for (const item of items) {
    const unit =
      item.kind === "ready" ? (getReadyCaseById(item.productId)?.price ?? 0) : item.unitPrice;
    if (unit <= 0) continue;
    for (let i = 0; i < item.qty; i += 1) units.push(unit);
  }
  return units;
}

function clampDiscount(discount: number, subtotal: number, maxDiscount?: number): number {
  let next = Math.max(0, Math.round(discount));
  if (typeof maxDiscount === "number") next = Math.min(next, maxDiscount);
  return Math.min(next, subtotal);
}

export function discountForCoupon(coupon: Coupon, items: CartLineItem[]): CouponApplyResult {
  const subtotal = getCartSubtotal(items);
  const qty = getCartCount(items);
  const units = cartUnitPrices(items);

  if (qty < coupon.minQty) {
    return { error: `این کد برای حداقل ${coupon.minQty} قاب است.` };
  }
  if (typeof coupon.minSubtotal === "number" && subtotal < coupon.minSubtotal) {
    return { error: "مبلغ سبد برای این کد کافی نیست." };
  }

  let discountAmount = 0;
  if (coupon.kind === "percent") {
    discountAmount = clampDiscount((subtotal * coupon.value) / 100, subtotal, coupon.maxDiscount);
  } else if (coupon.kind === "fixed") {
    discountAmount = clampDiscount(coupon.value, subtotal, coupon.maxDiscount);
  } else if (coupon.kind === "second_item_percent") {
    if (units.length < 2) return { error: "این کد برای خرید حداقل دو قاب است." };
    const cheapest = Math.min(...units);
    discountAmount = clampDiscount((cheapest * coupon.value) / 100, subtotal, coupon.maxDiscount);
  } else {
    if (units.length < 2) return { error: "این کد برای خرید حداقل دو قاب است." };
    const ranked = [...units].sort((a, b) => b - a);
    const pairSum = ranked[0] + ranked[1];
    if (coupon.value >= pairSum) {
      return { error: "قیمت ویژه باید کمتر از قیمت دو قاب باشد." };
    }
    discountAmount = clampDiscount(pairSum - coupon.value, subtotal, coupon.maxDiscount);
  }

  if (discountAmount <= 0) {
    return { error: "این کد روی سبد فعلی تخفیفی ایجاد نمی‌کند." };
  }

  return {
    code: coupon.code,
    subtotal,
    discountAmount,
    payable: subtotal - discountAmount,
  };
}

export function quoteCoupon(
  coupon: Coupon | undefined,
  items: CartLineItem[],
  context: CouponContext,
): CouponApplyResult {
  if (!coupon) return { error: "کد تخفیف معتبر نیست." };
  if (!coupon.enabled) return { error: "این کد تخفیف فعال نیست." };

  const now = context.now ?? new Date();
  if (coupon.startsAt && Date.parse(coupon.startsAt) > now.getTime()) {
    return { error: "زمان استفاده از این کد هنوز شروع نشده است." };
  }
  if (coupon.endsAt && Date.parse(coupon.endsAt) < now.getTime()) {
    return { error: "مهلت این کد تخفیف تمام شده است." };
  }
  if (typeof coupon.usageLimit === "number" && coupon.usedCount >= coupon.usageLimit) {
    return { error: "سقف استفاده از این کد پر شده است." };
  }

  const phone = context.phone.trim();
  if (!phone) return { error: "برای اعمال کد تخفیف شماره موبایل لازم است." };

  if (coupon.firstOrderOnly && context.priorOrderCount > 0) {
    return { error: "این کد فقط برای اولین سفارش است." };
  }

  const phoneUses = coupon.usedBy[phone] ?? 0;
  const perPhoneLimit = coupon.perPhoneLimit ?? (coupon.firstOrderOnly ? 1 : undefined);
  if (typeof perPhoneLimit === "number" && phoneUses >= perPhoneLimit) {
    return { error: "این کد قبلاً برای این شماره استفاده شده است." };
  }

  return discountForCoupon(coupon, items);
}

export function quoteCouponFromDocument(
  doc: CouponsDocument,
  code: string,
  items: CartLineItem[],
  context: CouponContext,
): CouponApplyResult {
  return quoteCoupon(findCouponByCode(doc, code), items, context);
}

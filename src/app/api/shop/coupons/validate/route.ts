import { NextResponse } from "next/server";

import { couponApplyError } from "@/lib/coupons/apply";
import { quoteStoredCoupon } from "@/lib/coupons/store";
import { normalizeIranPhone } from "@/lib/phone";
import { normalizeCartItem, type CartLineItem } from "@/lib/shop/types";

export const dynamic = "force-dynamic";

function parseItems(value: unknown): CartLineItem[] | { error: string } {
  if (!Array.isArray(value) || value.length === 0 || value.length > 50) {
    return { error: "سبد خرید خالی است." };
  }
  const items: CartLineItem[] = [];
  for (const entry of value) {
    const item = normalizeCartItem(entry);
    if (!item) return { error: "اقلام سفارش معتبر نیست." };
    items.push(item);
  }
  return items;
}

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "درخواست نامعتبر است." }, { status: 400 });
  }

  const record = body && typeof body === "object" ? (body as Record<string, unknown>) : {};
  const code = typeof record.code === "string" ? record.code : "";
  const phone = typeof record.phone === "string" ? normalizeIranPhone(record.phone) : null;
  if (!phone) {
    return NextResponse.json({ error: "برای اعمال کد تخفیف شماره موبایل معتبر لازم است." }, { status: 400 });
  }

  const items = parseItems(record.items);
  if (!Array.isArray(items)) {
    return NextResponse.json({ error: items.error }, { status: 400 });
  }

  const quote = quoteStoredCoupon(code, items, phone);
  if (couponApplyError(quote)) {
    return NextResponse.json({ error: quote.error }, { status: 400 });
  }
  return NextResponse.json(quote);
}

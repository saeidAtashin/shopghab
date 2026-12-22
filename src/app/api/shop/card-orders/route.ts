import { NextResponse } from "next/server";

import { couponApplyError } from "@/lib/coupons/apply";
import { redeemStoredCoupon, rollbackStoredCoupon } from "@/lib/coupons/store";
import { orderFieldsError, parseOrderFields, receiptExtension } from "@/lib/shop/activity";
import { createCardOrder } from "@/lib/shop/activity-store";
import { notifyOrderPlaced } from "@/lib/sms/order-sms";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  let form: FormData;
  try {
    form = await request.formData();
  } catch {
    return NextResponse.json({ error: "درخواست نامعتبر است." }, { status: 400 });
  }

  const parsed = parseOrderFields({
    name: form.get("name"),
    phone: form.get("phone"),
    address: form.get("address"),
    province: form.get("province"),
    city: form.get("city"),
    street: form.get("street"),
    postalCode: form.get("postalCode"),
    note: form.get("note"),
    items: form.get("items"),
  });
  if (orderFieldsError(parsed)) {
    return NextResponse.json({ error: parsed.error }, { status: 400 });
  }

  const file = form.get("receipt");
  if (!(file instanceof File) || file.size === 0) {
    return NextResponse.json({ error: "تصویر رسید پرداخت الزامی است." }, { status: 400 });
  }

  const bytes = new Uint8Array(await file.arrayBuffer());
  const ext = receiptExtension(bytes);
  if (!ext) {
    return NextResponse.json(
      { error: "رسید باید تصویر JPG، PNG یا WebP و کمتر از ۵ مگابایت باشد." },
      { status: 400 },
    );
  }

  const couponCode = typeof form.get("couponCode") === "string" ? String(form.get("couponCode")).trim() : "";
  let redeemedCode = "";

  try {
    let draft: typeof parsed & {
      subtotal: number;
      couponCode?: string;
      discountAmount?: number;
    } = {
      ...parsed,
      subtotal: parsed.amount,
    };

    if (couponCode) {
      const quote = await redeemStoredCoupon(couponCode, parsed.items, parsed.phone);
      if (couponApplyError(quote)) {
        return NextResponse.json({ error: quote.error }, { status: 400 });
      }
      redeemedCode = quote.code;
      draft = {
        ...parsed,
        amount: quote.payable,
        subtotal: quote.subtotal,
        couponCode: quote.code,
        discountAmount: quote.discountAmount,
      };
    }

    const order = await createCardOrder(draft, bytes, ext);
    await notifyOrderPlaced({
      orderCode: order.orderCode,
      amount: order.amount,
      name: order.name,
      phone: order.phone,
    });
    return NextResponse.json({
      orderId: order.id,
      orderCode: order.orderCode,
      amount: order.amount,
    });
  } catch (error) {
    if (redeemedCode) {
      await rollbackStoredCoupon(redeemedCode, parsed.phone).catch(() => undefined);
    }
    console.error(error);
    return NextResponse.json({ error: "ثبت سفارش انجام نشد." }, { status: 500 });
  }
}

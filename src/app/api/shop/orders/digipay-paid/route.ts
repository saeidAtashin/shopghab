import { NextResponse } from "next/server";

import { markDigipayOrderPaid } from "@/lib/shop/activity-store";
import { notifyOrderPlaced } from "@/lib/sms/order-sms";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "درخواست نامعتبر است." }, { status: 400 });
  }

  const record = body && typeof body === "object" ? (body as Record<string, unknown>) : {};
  const orderId = typeof record.orderId === "string" ? record.orderId.trim() : "";
  if (!orderId) {
    return NextResponse.json({ error: "شناسه سفارش الزامی است." }, { status: 400 });
  }

  try {
    const result = await markDigipayOrderPaid(orderId);
    if (!result) {
      return NextResponse.json({ error: "سفارش دیجی‌پی پیدا نشد." }, { status: 404 });
    }
    if (result.updated) {
      await notifyOrderPlaced({
        orderCode: result.order.orderCode,
        amount: result.order.amount,
        name: result.order.name,
        phone: result.order.phone,
      });
    }
    return NextResponse.json({
      orderId: result.order.id,
      orderCode: result.order.orderCode,
      status: result.order.status,
    });
  } catch (error) {
    console.error(error);
    return NextResponse.json({ error: "ثبت پرداخت انجام نشد." }, { status: 500 });
  }
}

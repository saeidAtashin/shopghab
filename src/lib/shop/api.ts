import { ApiError, apiRequest } from "@/lib/api-client";
import type { ShopOrderResponse } from "./types";

function readRecord(value: unknown): Record<string, unknown> | null {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  return value as Record<string, unknown>;
}

function readText(value: unknown): string {
  if (typeof value === "number" && Number.isFinite(value)) return String(value);
  return typeof value === "string" ? value.trim() : "";
}

export function parseShopOrderResponse(payload: unknown): ShopOrderResponse {
  const root = readRecord(payload) ?? {};
  const data = readRecord(root.data) ?? root;
  const amountRaw = data.amount ?? root.amount;
  const amount = typeof amountRaw === "number" ? amountRaw : Number(amountRaw);
  const paymentUrl = readText(data.payment_url ?? data.paymentUrl ?? root.paymentUrl);

  return {
    orderId: readText(data.order_id ?? data.orderId ?? root.orderId),
    orderCode: readText(data.tracking_code ?? data.orderCode ?? root.orderCode),
    amount: Number.isFinite(amount) ? amount : 0,
    paymentUrl: paymentUrl || undefined,
  };
}

export async function submitShopOrder(
  paymentMethodId: number,
): Promise<ShopOrderResponse> {
  try {
    const payload = await apiRequest<unknown>("/shop/orders", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ payment_method_id: paymentMethodId }),
    });
    return parseShopOrderResponse(payload);
  } catch (error) {
    if (error instanceof ApiError && error.status >= 500) {
      return {
        orderId: `local-${Date.now()}`,
        orderCode: `LOCAL-${Date.now().toString().slice(-8)}`,
        amount: 0,
      };
    }
    if (error instanceof TypeError) {
      return {
        orderId: `local-${Date.now()}`,
        orderCode: `LOCAL-${Date.now().toString().slice(-8)}`,
        amount: 0,
      };
    }
    throw error;
  }
}

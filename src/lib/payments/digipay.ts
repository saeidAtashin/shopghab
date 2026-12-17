import { getAuthToken } from "@/lib/auth-storage";
import { ApiError, apiRequest } from "@/lib/api-client";

export type ListedPaymentMethod = {
  code: string;
  title?: string;
  description?: string;
};

const METHOD_LIST_KEYS = ["results", "methods", "payment_methods", "data"] as const;

export type DigiPayRequestResponse = {
  paymentUrl: string;
};

export type DigiPayVerifyResponse = {
  success: boolean;
  refId?: string;
  message?: string;
};

function readText(value: unknown): string | undefined {
  return typeof value === "string" && value.trim() ? value : undefined;
}

function asListedMethod(value: unknown): ListedPaymentMethod | null {
  if (!value || typeof value !== "object") return null;
  const record = value as Record<string, unknown>;
  const code = readText(record.code)?.trim();
  if (!code) return null;
  return {
    code,
    title: readText(record.title),
    description: readText(record.description),
  };
}

function readPaymentMethods(payload: unknown): ListedPaymentMethod[] {
  const wrapped =
    payload && typeof payload === "object" && !Array.isArray(payload)
      ? METHOD_LIST_KEYS.map((key) => (payload as Record<string, unknown>)[key]).find(
          Array.isArray,
        )
      : undefined;
  const list = Array.isArray(payload) ? payload : wrapped;
  if (!Array.isArray(list)) return [];
  return list.flatMap((item) => {
    const method = asListedMethod(item);
    return method ? [method] : [];
  });
}

export async function listPaymentMethods(
  signal?: AbortSignal,
): Promise<ListedPaymentMethod[]> {
  if (!getAuthToken()) return [];

  try {
    const result = await apiRequest<unknown>("/order/payment-methods", { signal });
    return readPaymentMethods(result);
  } catch (error) {
    if (error instanceof Error && error.name === "AbortError") throw error;
    return [];
  }
}

function readableGatewayError(error: unknown, fallback: string): Error {
  if (error instanceof ApiError) {
    const generic =
      error.status === 404 ||
      error.status >= 500 ||
      error.message.startsWith("Request failed");
    if (generic) return new Error(fallback);
    return new Error(error.message);
  }
  if (error instanceof Error && error.name === "AbortError") return error;
  return new Error(fallback);
}

export async function requestDigiPayPayment(
  orderId: number,
): Promise<DigiPayRequestResponse> {
  try {
    const result = await apiRequest<DigiPayRequestResponse>(
      "/order/payments/digipay/request",
      {
        method: "POST",
        body: JSON.stringify({ orderId }),
        headers: { "Content-Type": "application/json" },
      },
    );
    if (!result?.paymentUrl) {
      throw new Error("لینک پرداخت از درگاه دریافت نشد.");
    }
    return result;
  } catch (error) {
    if (error instanceof Error && error.message === "لینک پرداخت از درگاه دریافت نشد.") {
      throw error;
    }
    throw readableGatewayError(
      error,
      "درگاه دیجی‌پی در دسترس نیست. لطفاً روش دیگری را انتخاب کنید.",
    );
  }
}

export async function verifyDigiPayPayment(
  orderId: string,
): Promise<DigiPayVerifyResponse> {
  const raw = orderId.trim();
  if (!/^\d+$/.test(raw)) {
    return { success: false, message: "شناسه سفارش معتبر نیست." };
  }

  try {
    const result = await apiRequest<DigiPayVerifyResponse>(
      `/order/payments/digipay/verify?orderId=${encodeURIComponent(raw)}`,
    );
    return {
      success: result?.success === true,
      refId: typeof result?.refId === "string" ? result.refId : undefined,
      message: typeof result?.message === "string" ? result.message : undefined,
    };
  } catch (error) {
    throw readableGatewayError(
      error,
      "نتیجه پرداخت از سرور دریافت نشد. اگر مبلغی کم شده، کمی بعد وضعیت سفارش را بررسی کنید.",
    );
  }
}

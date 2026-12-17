import { ApiError, apiRequest } from "@/lib/api-client";

/** Shop prices are toman. TorobPay accepts 20,000 to 100,000,000 toman. */
export const TOROBPAY_MIN_TOMAN = 20_000;
export const TOROBPAY_MAX_TOMAN = 100_000_000;

export type TorobPayEligibility = {
  eligible: boolean;
  title?: string;
  description?: string;
};

export type TorobPayRequestResponse = {
  paymentUrl: string;
};

export type TorobPayVerifyResponse = {
  success: boolean;
  refId?: string;
  message?: string;
};

export class TorobPayPaymentError extends Error {
  focusPostalCode: boolean;

  constructor(message: string, focusPostalCode = false) {
    super(message);
    this.name = "TorobPayPaymentError";
    this.focusPostalCode = focusPostalCode;
  }
}

export function parseTorobOrderId(value: unknown): number | null {
  const raw = typeof value === "number" ? String(value) : typeof value === "string" ? value.trim() : "";
  if (!/^\d+$/.test(raw)) return null;
  const orderId = Number(raw);
  if (!Number.isSafeInteger(orderId) || orderId <= 0) return null;
  return orderId;
}

function amountInRange(amountToman: number): boolean {
  return (
    Number.isFinite(amountToman) &&
    amountToman >= TOROBPAY_MIN_TOMAN &&
    amountToman <= TOROBPAY_MAX_TOMAN
  );
}

function readableGatewayError(error: unknown, fallback: string): Error {
  if (error instanceof TorobPayPaymentError) return error;
  if (error instanceof ApiError) {
    if (error.reasons.includes("postal_code")) {
      return new TorobPayPaymentError(error.message, true);
    }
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

export async function checkTorobPayEligibility(
  amountToman: number,
  signal?: AbortSignal,
): Promise<TorobPayEligibility> {
  if (!amountInRange(amountToman)) {
    return { eligible: false };
  }

  try {
    const result = await apiRequest<TorobPayEligibility>(
      `/order/payments/torobpay/eligible?amount=${encodeURIComponent(String(Math.round(amountToman)))}`,
      { auth: false, signal, timeoutMs: 25_000 },
    );
    return {
      eligible: result?.eligible === true,
      title: typeof result?.title === "string" ? result.title : undefined,
      description:
        typeof result?.description === "string" ? result.description : undefined,
    };
  } catch (error) {
    if (error instanceof Error && error.name === "AbortError") throw error;
    return { eligible: false };
  }
}

export async function requestTorobPayPayment(
  orderId: number,
  paymentMethodId: number,
): Promise<TorobPayRequestResponse> {
  try {
    const result = await apiRequest<TorobPayRequestResponse>(
      "/order/payments/torobpay/request",
      {
        method: "POST",
        body: JSON.stringify({ orderId, payment_method_id: paymentMethodId }),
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
      "درگاه ترب‌پی در دسترس نیست. لطفاً روش دیگری را انتخاب کنید.",
    );
  }
}

export async function verifyTorobPayPayment(
  orderId: string,
): Promise<TorobPayVerifyResponse> {
  const parsed = parseTorobOrderId(orderId);
  if (parsed === null) {
    return { success: false, message: "شناسه سفارش معتبر نیست." };
  }

  try {
    const result = await apiRequest<TorobPayVerifyResponse>(
      `/order/payments/torobpay/verify?orderId=${encodeURIComponent(String(parsed))}`,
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

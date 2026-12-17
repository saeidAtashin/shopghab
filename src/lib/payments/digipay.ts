import { getAuthToken } from "@/lib/auth-storage";
import { ApiError, apiRequest } from "@/lib/api-client";

export type ListedPaymentMethod = {
  id: number;
  code: string;
  title?: string;
  description?: string;
};

const METHOD_CODES: Record<"zarinpal" | "torobpay" | "digipay", string[]> = {
  zarinpal: ["zarinpal"],
  torobpay: ["torobpay", "torob", "torob_pay", "torob-pay"],
  digipay: ["digipay"],
};

function readMethodId(value: unknown): number | undefined {
  const raw = typeof value === "number" ? value : typeof value === "string" ? Number(value) : NaN;
  if (!Number.isSafeInteger(raw) || raw <= 0) return undefined;
  return raw;
}

export function listedPaymentMethodId(
  methods: ListedPaymentMethod[],
  method: "zarinpal" | "torobpay" | "digipay",
): number | null {
  const codes = new Set(METHOD_CODES[method]);
  const match = methods.find((item) => codes.has(item.code.trim().toLowerCase()));
  return match?.id ?? null;
}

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

function methodCode(record: Record<string, unknown>): string | undefined {
  return readText(record.code)?.trim() || readText(record.slug)?.trim();
}

function asListedMethod(value: unknown): ListedPaymentMethod | null {
  if (!value || typeof value !== "object") return null;
  const record = value as Record<string, unknown>;
  const code = methodCode(record);
  const id = readMethodId(record.id);
  if (!code || id === undefined) return null;
  return {
    id,
    code,
    title: readText(record.title) || readText(record.name),
    description: readText(record.description),
  };
}

function listedMethods(value: unknown): ListedPaymentMethod[] {
  if (!Array.isArray(value)) return [];
  return value.flatMap((item) => {
    const method = asListedMethod(item);
    return method ? [method] : [];
  });
}

export function parseListedPaymentMethods(payload: unknown): ListedPaymentMethod[] {
  if (Array.isArray(payload)) return listedMethods(payload);
  if (!payload || typeof payload !== "object") return [];
  const record = payload as Record<string, unknown>;
  const data = record.data;
  const nestedResults =
    data && typeof data === "object" && !Array.isArray(data)
      ? (data as Record<string, unknown>).results
      : undefined;
  for (const candidate of [record.results, record.methods, record.payment_methods, data, nestedResults]) {
    const methods = listedMethods(candidate);
    if (methods.length > 0 || Array.isArray(candidate)) return methods;
  }
  return [];
}

export async function listPaymentMethods(
  signal?: AbortSignal,
): Promise<ListedPaymentMethod[]> {
  if (!getAuthToken()) return [];

  try {
    const result = await apiRequest<unknown>("/order/payment-methods", { signal });
    return parseListedPaymentMethods(result);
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
  paymentMethodId: number,
): Promise<DigiPayRequestResponse> {
  try {
    const result = await apiRequest<DigiPayRequestResponse>(
      "/order/payments/digipay/request",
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

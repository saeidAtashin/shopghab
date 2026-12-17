import { ApiError, apiRequest } from "@/lib/api-client";

/** TorobPay minimum is 200,000 rial. Shop prices are in toman. */
export const TOROBPAY_MIN_TOMAN = 20_000;

export type TorobPayEligibility = {
  eligible: boolean;
  title?: string;
  description?: string;
};

export type TorobPayCartItem = {
  id: string;
  name: string;
  count: number;
  amount: number;
  category: string;
};

export type TorobPayRequestInput = {
  orderId: string;
  amount: number;
  name: string;
  phone: string;
  address: string;
  province: string;
  city: string;
  postalCode: string;
  items: TorobPayCartItem[];
};

export type TorobPayRequestResponse = {
  paymentUrl: string;
};

export type TorobPayVerifyResponse = {
  success: boolean;
  refId?: string;
  message?: string;
};

function readableGatewayError(error: unknown, fallback: string): Error {
  if (error instanceof ApiError) {
    const generic =
      error.status === 404 ||
      error.status >= 500 ||
      error.message.startsWith("Request failed");
    if (generic) {
      return new Error(fallback);
    }
    return new Error(error.message);
  }
  if (error instanceof Error && error.name === "AbortError") {
    return error;
  }
  return new Error(fallback);
}

export async function checkTorobPayEligibility(
  amountToman: number,
  signal?: AbortSignal,
): Promise<TorobPayEligibility> {
  if (!Number.isFinite(amountToman) || amountToman < TOROBPAY_MIN_TOMAN) {
    return { eligible: false };
  }

  try {
    const result = await apiRequest<TorobPayEligibility>(
      `/payments/torobpay/eligible?amount=${encodeURIComponent(String(Math.round(amountToman)))}`,
      { auth: false, signal },
    );
    return {
      eligible: result?.eligible === true,
      title: typeof result?.title === "string" ? result.title : undefined,
      description:
        typeof result?.description === "string" ? result.description : undefined,
    };
  } catch (error) {
    if (error instanceof Error && error.name === "AbortError") {
      throw error;
    }
    return { eligible: false };
  }
}

export async function requestTorobPayPayment(
  input: TorobPayRequestInput,
): Promise<TorobPayRequestResponse> {
  try {
    const result = await apiRequest<TorobPayRequestResponse>("/payments/torobpay/request", {
      method: "POST",
      body: JSON.stringify(input),
      headers: { "Content-Type": "application/json" },
    });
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
  try {
    return await apiRequest<TorobPayVerifyResponse>(
      `/payments/torobpay/verify?orderId=${encodeURIComponent(orderId)}`,
      { auth: false },
    );
  } catch (error) {
    throw readableGatewayError(
      error,
      "نتیجه پرداخت از سرور دریافت نشد. اگر مبلغی کم شده، کمی بعد وضعیت سفارش را بررسی کنید.",
    );
  }
}

import { apiRequest } from "@/lib/api-client";

export type PaymentVerifyResponse = {
  success: boolean;
  refId?: string;
  message?: string;
};

export async function verifyZarinPalPayment(
  authority: string,
  orderId: string,
): Promise<PaymentVerifyResponse> {
  return apiRequest<PaymentVerifyResponse>(
    `/payments/zarinpal/verify?Authority=${encodeURIComponent(authority)}&orderId=${encodeURIComponent(orderId)}`,
    { auth: false },
  );
}

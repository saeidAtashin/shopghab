import { normalizeIranPhone } from "@/lib/phone";
import { SITE_PHONE } from "@/lib/seo/site";

export const SMS_IR_VERIFY_URL = "https://api.sms.ir/v1/send/verify";
export const SMS_PARAM_MAX = 40;
export const ORDER_SMS_CUSTOMER_PATTERN = "g0oz190myrsjoqm";
export const ORDER_SMS_ADMIN_PATTERN = "8ykw8gk256ej6f0";

const SMS_TIMEOUT_MS = 8_000;

export type SmsParameter = {
  name: string;
  value: string;
};

export type SmsVerifyRequest = {
  mobile: string;
  templateId: string;
  parameters: SmsParameter[];
};

export type OrderSmsNotice = {
  orderCode: string;
  amount: number;
  name: string;
  phone: string;
};

export type OrderSmsConfig = {
  apiKey: string;
  customerPattern: string;
  adminPattern: string;
  adminMobile: string | null;
};

export function clipSmsValue(value: string): string {
  return value.trim().slice(0, SMS_PARAM_MAX);
}

export function formatSmsAmount(amount: number): string {
  if (!Number.isFinite(amount)) return "0";
  return String(Math.max(0, Math.round(amount)));
}

export function resolveOrderSmsConfig(env: NodeJS.ProcessEnv): OrderSmsConfig | null {
  const apiKey = env.SMS_IR_API_KEY?.trim() ?? "";
  if (!apiKey) return null;

  return {
    apiKey,
    customerPattern: env.SMS_ORDER_CUSTOMER_PATTERN?.trim() || ORDER_SMS_CUSTOMER_PATTERN,
    adminPattern: env.SMS_ORDER_ADMIN_PATTERN?.trim() || ORDER_SMS_ADMIN_PATTERN,
    adminMobile: normalizeIranPhone(env.SMS_ADMIN_MOBILE?.trim() || SITE_PHONE),
  };
}

export function buildOrderSmsRequests(
  notice: OrderSmsNotice,
  config: Pick<OrderSmsConfig, "customerPattern" | "adminPattern" | "adminMobile">,
): SmsVerifyRequest[] {
  const code = clipSmsValue(notice.orderCode);
  const amount = clipSmsValue(formatSmsAmount(notice.amount));
  const name = clipSmsValue(notice.name);
  const customerPhone = normalizeIranPhone(notice.phone);
  const requests: SmsVerifyRequest[] = [];

  if (config.customerPattern && customerPhone) {
    requests.push({
      mobile: customerPhone,
      templateId: config.customerPattern,
      parameters: [
        { name: "code", value: code },
        { name: "amount", value: amount },
      ],
    });
  }

  if (config.adminPattern && config.adminMobile) {
    requests.push({
      mobile: config.adminMobile,
      templateId: config.adminPattern,
      parameters: [
        { name: "code", value: code },
        { name: "amount", value: amount },
        { name: "name", value: name },
        { name: "mobile", value: customerPhone ?? clipSmsValue(notice.phone) },
      ],
    });
  }

  return requests;
}

async function sendVerify(apiKey: string, request: SmsVerifyRequest): Promise<void> {
  const response = await fetch(SMS_IR_VERIFY_URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Accept: "application/json",
      "x-api-key": apiKey,
    },
    body: JSON.stringify(request),
    signal: AbortSignal.timeout(SMS_TIMEOUT_MS),
  });

  if (!response.ok) {
    throw new Error(`sms.ir ${response.status}`);
  }

  const body = (await response.json().catch(() => null)) as { status?: number } | null;
  if (body && typeof body.status === "number" && body.status !== 1) {
    throw new Error(`sms.ir status ${body.status}`);
  }
}

export async function notifyOrderPlaced(notice: OrderSmsNotice): Promise<void> {
  const config = resolveOrderSmsConfig(process.env);
  if (!config) return;

  const requests = buildOrderSmsRequests(notice, config);
  await Promise.all(
    requests.map(async (request) => {
      try {
        await sendVerify(config.apiKey, request);
      } catch (error) {
        console.error("order sms failed", request.templateId, error);
      }
    }),
  );
}

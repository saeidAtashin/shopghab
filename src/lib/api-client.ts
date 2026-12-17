import { getAuthToken } from "@/lib/auth-storage";

const DEFAULT_SERVER_API_BASE_URL = "https://api.k3isonfire.ir/api/v1";
const BROWSER_API_BASE_URL = "/api/v1";
const DEFAULT_TENANT_ID = "shop-ghab";

function normalizeBaseUrl(baseUrl: string): string {
  return baseUrl.endsWith("/") ? baseUrl.slice(0, -1) : baseUrl;
}

export function getApiBaseUrl(): string {
  const configured = process.env.NEXT_PUBLIC_API_BASE_URL?.trim();
  if (configured) {
    return normalizeBaseUrl(configured);
  }

  if (typeof window !== "undefined") {
    return BROWSER_API_BASE_URL;
  }

  return normalizeBaseUrl(
    process.env.API_BASE_URL?.trim() || DEFAULT_SERVER_API_BASE_URL,
  );
}

export function getTenantId(): string {
  return process.env.NEXT_PUBLIC_API_TENANT_ID?.trim() || DEFAULT_TENANT_ID;
}

function buildUrl(path: string): string {
  if (/^https?:\/\//i.test(path)) {
    return path;
  }

  const cleanedPath = path.startsWith("/") ? path : `/${path}`;
  return `${getApiBaseUrl()}${cleanedPath}`;
}

export class ApiError extends Error {
  status: number;
  reasons: string[];

  constructor(message: string, status: number, reasons: string[] = []) {
    super(message);
    this.status = status;
    this.reasons = reasons;
  }
}

function errorDetailMessage(payload: unknown): string | undefined {
  if (!payload || typeof payload !== "object" || !("details" in payload)) return undefined;
  const details = (payload as { details?: unknown }).details;
  if (!Array.isArray(details)) return undefined;
  for (const item of details) {
    if (!item || typeof item !== "object" || !("message" in item)) continue;
    const message = (item as { message?: unknown }).message;
    if (typeof message === "string" && message.trim()) return message.trim();
  }
  return undefined;
}

function errorReasons(payload: unknown): string[] {
  if (!payload || typeof payload !== "object" || !("details" in payload)) return [];
  const details = (payload as { details?: unknown }).details;
  if (!Array.isArray(details)) return [];
  return details.flatMap((item) => {
    if (!item || typeof item !== "object" || !("reason" in item)) return [];
    const reason = (item as { reason?: unknown }).reason;
    return typeof reason === "string" && reason.trim() ? [reason] : [];
  });
}

type ApiRequestOptions = Omit<RequestInit, "headers"> & {
  headers?: HeadersInit;
  auth?: boolean;
  timeoutMs?: number;
  next?: { revalidate?: number | false; tags?: string[] };
};

export async function apiRequest<T = unknown>(
  path: string,
  options: ApiRequestOptions = {},
): Promise<T> {
  const { auth = true, signal: userSignal, timeoutMs = 10_000, ...requestOptions } = options;
  const headers = new Headers(requestOptions.headers ?? {});
  headers.set("X-Tenant-ID", getTenantId());
  const token = auth ? getAuthToken() : null;

  if (token) {
    headers.set("Authorization", `Bearer ${token}`);
  }

  const timeoutSignal = AbortSignal.timeout(timeoutMs);
  const signal =
    userSignal && typeof AbortSignal.any === "function"
      ? AbortSignal.any([userSignal, timeoutSignal])
      : (userSignal ?? timeoutSignal);

  const response = await fetch(buildUrl(path), {
    ...requestOptions,
    headers,
    signal,
  });

  let payload: unknown = null;
  try {
    payload = await response.json();
  } catch {
    payload = null;
  }

  if (!response.ok) {
    const detailMessage = errorDetailMessage(payload);
    const topMessage =
      payload &&
        typeof payload === "object" &&
        "message" in payload &&
        typeof (payload as { message?: unknown }).message === "string"
        ? (payload as { message: string }).message
        : undefined;
    const message = detailMessage || topMessage || `Request failed with status ${response.status}`;
    throw new ApiError(message, response.status, errorReasons(payload));
  }

  return payload as T;
}

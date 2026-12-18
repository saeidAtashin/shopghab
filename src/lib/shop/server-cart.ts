import { ApiError, apiRequest } from "@/lib/api-client";
import { cartLineLookupSlugs, findProductTypeIdBySlug } from "./product-type";
import type { CartLineItem } from "./types";

const GUEST_UID_KEY = "shop-guest-uid";
const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export const MISSING_SERVER_CART_MESSAGE = "سبد خرید پیدا نشد.";
export const PRODUCT_NOT_IN_CATALOG_MESSAGE = "این کالا در سیستم فروش ثبت نشده است.";

function createGuestUid(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, (char) => {
    const random = Math.floor(Math.random() * 16);
    const value = char === "x" ? random : (random & 0x3) | 0x8;
    return value.toString(16);
  });
}

export function getGuestUid(): string {
  if (typeof window === "undefined") return createGuestUid();
  const existing = localStorage.getItem(GUEST_UID_KEY)?.trim() ?? "";
  if (UUID_PATTERN.test(existing)) return existing;
  const created = createGuestUid();
  localStorage.setItem(GUEST_UID_KEY, created);
  return created;
}

function cartLineProductTypeId(item: CartLineItem): number | null {
  const raw = item.productTypeId;
  if (typeof raw !== "number" || !Number.isSafeInteger(raw) || raw <= 0) return null;
  return raw;
}

function readItemList(value: unknown): unknown[] | null {
  return Array.isArray(value) ? value : null;
}

function readPositiveInt(value: unknown): number | null {
  const raw = typeof value === "number" ? value : typeof value === "string" ? Number(value) : NaN;
  if (!Number.isSafeInteger(raw) || raw <= 0) return null;
  return raw;
}

export function readDraftOrderId(payload: unknown): number | null {
  if (!payload || typeof payload !== "object" || Array.isArray(payload)) return null;
  const record = payload as Record<string, unknown>;
  const data =
    record.data && typeof record.data === "object" && !Array.isArray(record.data)
      ? (record.data as Record<string, unknown>)
      : null;
  return readPositiveInt(data?.id) ?? readPositiveInt(record.id);
}

function readCartItems(payload: unknown): unknown[] {
  if (Array.isArray(payload)) return payload;
  if (!payload || typeof payload !== "object") return [];
  const record = payload as Record<string, unknown>;
  const data = record.data;
  const nested =
    data && typeof data === "object" && !Array.isArray(data)
      ? (data as Record<string, unknown>)
      : undefined;
  const order =
    record.order && typeof record.order === "object"
      ? (record.order as Record<string, unknown>)
      : undefined;
  for (const candidate of [
    record.items,
    record.results,
    record.cart_items,
    record.lines,
    nested?.items,
    nested?.results,
    nested?.cart_items,
    order?.items,
    readItemList(data),
  ]) {
    const items = readItemList(candidate);
    if (items) return items;
  }
  return [];
}

type ServerCartSnapshot = {
  orderId: number | null;
  items: unknown[];
};

export async function fetchServerCart(guestUid: string): Promise<ServerCartSnapshot | null> {
  try {
    const result = await apiRequest<unknown>(
      `/order/cart?guest_uid=${encodeURIComponent(guestUid)}`,
    );
    return {
      orderId: readDraftOrderId(result),
      items: readCartItems(result),
    };
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) return null;
    throw error;
  }
}

export async function addServerCartItem(
  productType: number,
  guestUid: string,
): Promise<void> {
  await apiRequest("/order/cart/items", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ product_type: productType, guest_uid: guestUid }),
  });
}

async function resolveLineProductType(
  line: CartLineItem,
  cache: Map<string, number | null>,
): Promise<number> {
  const existing = cartLineProductTypeId(line);
  if (existing !== null) return existing;

  for (const slug of cartLineLookupSlugs(line)) {
    let id = cache.get(slug);
    if (id === undefined) {
      id = await findProductTypeIdBySlug(slug);
      cache.set(slug, id);
    }
    if (id !== null) return id;
  }

  throw new Error(PRODUCT_NOT_IN_CATALOG_MESSAGE);
}

function snapshotOrderId(cart: ServerCartSnapshot | null): number {
  if (!cart || cart.items.length === 0 || cart.orderId === null) {
    throw new Error(MISSING_SERVER_CART_MESSAGE);
  }
  return cart.orderId;
}

export async function ensureServerCart(lines: CartLineItem[]): Promise<number> {
  const guestUid = getGuestUid();
  const existing = await fetchServerCart(guestUid);
  if (existing && existing.items.length > 0) return snapshotOrderId(existing);

  if (lines.length === 0) {
    throw new Error(MISSING_SERVER_CART_MESSAGE);
  }

  const productTypes: number[] = [];
  const slugCache = new Map<string, number | null>();
  for (const line of lines) {
    productTypes.push(await resolveLineProductType(line, slugCache));
  }

  for (const productType of productTypes) {
    await addServerCartItem(productType, guestUid);
  }

  return snapshotOrderId(await fetchServerCart(guestUid));
}

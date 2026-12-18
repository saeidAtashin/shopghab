export type ReadyCartLineItem = {
  kind: "ready";
  productId: string;
  qty: number;
  productTypeId?: number;
};

export type CustomCartLineItem = {
  kind: "custom";
  designId: string;
  previewUrl: string;
  qty: number;
  unitPrice: number;
  title: string;
  brandSlug: string;
  modelSlug: string;
  caseTypeSlug: string;
  description?: string;
  productTypeId?: number;
};

export type CatalogCartLineItem = {
  kind: "catalog";
  templateSlug: string;
  previewUrl: string;
  qty: number;
  unitPrice: number;
  title: string;
  brandSlug: string;
  modelSlug: string;
  caseTypeSlug: string;
  productTypeId?: number;
};

export type CartLineItem = ReadyCartLineItem | CustomCartLineItem | CatalogCartLineItem;

export type ShopOrderPayload = {
  name: string;
  phone: string;
  address?: string;
  note?: string;
  items: CartLineItem[];
  payment_method_id?: number;
};

export type ShopOrderResponse = {
  orderId: string;
  orderCode: string;
  amount: number;
  paymentUrl?: string;
};

export function getCartItemKey(item: CartLineItem): string {
  if (item.kind === "ready") return `ready:${item.productId}`;
  if (item.kind === "catalog") {
    return `catalog:${item.templateSlug}:${item.brandSlug}:${item.modelSlug}:${item.caseTypeSlug}`;
  }
  return `custom:${item.designId}`;
}

export function isReadyCartItem(item: CartLineItem): item is ReadyCartLineItem {
  return item.kind === "ready";
}

export function isCustomCartItem(item: CartLineItem): item is CustomCartLineItem {
  return item.kind === "custom";
}

export function isCatalogCartItem(item: CartLineItem): item is CatalogCartLineItem {
  return item.kind === "catalog";
}

function readProductTypeId(value: unknown): number | undefined {
  const raw = typeof value === "number" ? value : typeof value === "string" ? Number(value) : NaN;
  if (!Number.isSafeInteger(raw) || raw <= 0) return undefined;
  return raw;
}

/** Migrate legacy cart items without kind field */
export function normalizeCartItem(item: unknown): CartLineItem | null {
  if (!item || typeof item !== "object") return null;
  const obj = item as Record<string, unknown>;
  if (typeof obj.qty !== "number" || !Number.isInteger(obj.qty) || obj.qty <= 0) return null;

  const productTypeId = readProductTypeId(obj.productTypeId);
  if (obj.kind === "ready" && typeof obj.productId === "string") {
    return { kind: "ready", productId: obj.productId, qty: obj.qty, productTypeId };
  }
  if (obj.kind === "custom" && typeof obj.designId === "string") {
    return {
      kind: "custom",
      designId: obj.designId,
      previewUrl: String(obj.previewUrl ?? ""),
      qty: obj.qty,
      unitPrice: Number(obj.unitPrice) || 0,
      title: String(obj.title ?? "قاب سفارشی"),
      brandSlug: String(obj.brandSlug ?? ""),
      modelSlug: String(obj.modelSlug ?? ""),
      caseTypeSlug: String(obj.caseTypeSlug ?? ""),
      description: obj.description ? String(obj.description) : undefined,
      productTypeId,
    };
  }
  if (
    obj.kind === "catalog" &&
    typeof obj.templateSlug === "string" &&
    obj.templateSlug.length > 0 &&
    typeof obj.brandSlug === "string" &&
    typeof obj.modelSlug === "string" &&
    typeof obj.caseTypeSlug === "string"
  ) {
    return {
      kind: "catalog",
      templateSlug: obj.templateSlug,
      previewUrl: String(obj.previewUrl ?? ""),
      qty: obj.qty,
      unitPrice: Number(obj.unitPrice) || 0,
      title: String(obj.title ?? "طرح پیش‌ساخته"),
      brandSlug: obj.brandSlug,
      modelSlug: obj.modelSlug,
      caseTypeSlug: obj.caseTypeSlug,
      productTypeId,
    };
  }
  if (typeof obj.productId === "string") {
    return { kind: "ready", productId: obj.productId, qty: obj.qty, productTypeId };
  }
  return null;
}

import { getReadyCaseById } from "@/lib/cases/ready.static";
import { ApiError, apiRequest } from "@/lib/api-client";
import type { CartLineItem } from "./types";

const SLUG_PATTERN = /^[-a-zA-Z0-9_]+$/;

function readText(value: unknown): string | undefined {
  return typeof value === "string" && value.trim() ? value.trim() : undefined;
}

function readProductId(value: unknown): number | undefined {
  const raw = typeof value === "number" ? value : typeof value === "string" ? Number(value) : NaN;
  if (!Number.isSafeInteger(raw) || raw <= 0) return undefined;
  return raw;
}

function pushSlug(slugs: string[], value: string | undefined) {
  const slug = value?.trim() ?? "";
  if (!slug || slugs.includes(slug)) return;
  slugs.push(slug);
}

export function cartLineLookupSlugs(line: CartLineItem): string[] {
  const slugs: string[] = [];
  if (line.kind === "ready") {
    const ready = getReadyCaseById(line.productId);
    pushSlug(slugs, ready?.slug);
    pushSlug(slugs, ready?.modelSlug);
    if (!ready) pushSlug(slugs, line.productId);
    return slugs;
  }
  pushSlug(slugs, line.modelSlug);
  return slugs;
}

function collectRecords(payload: unknown): Record<string, unknown>[] {
  if (Array.isArray(payload)) {
    return payload.filter((item): item is Record<string, unknown> => !!item && typeof item === "object");
  }
  if (!payload || typeof payload !== "object") return [];
  const record = payload as Record<string, unknown>;
  const data = record.data;
  const nested =
    data && typeof data === "object" && !Array.isArray(data)
      ? (data as Record<string, unknown>)
      : undefined;
  const lists = [record.results, nested?.results, Array.isArray(data) ? data : undefined];
  for (const list of lists) {
    if (!Array.isArray(list)) continue;
    return list.filter((item): item is Record<string, unknown> => !!item && typeof item === "object");
  }
  return [record];
}

export function isEmptyProductList(payload: unknown): boolean {
  if (Array.isArray(payload)) return payload.length === 0;
  if (!payload || typeof payload !== "object") return false;
  const record = payload as Record<string, unknown>;
  const data = record.data;
  const nested =
    data && typeof data === "object" && !Array.isArray(data)
      ? (data as Record<string, unknown>)
      : undefined;
  if (Array.isArray(record.results)) return record.results.length === 0;
  if (Array.isArray(nested?.results)) return nested.results.length === 0;
  if (Array.isArray(data)) return data.length === 0;
  return false;
}

export function productIdMatchingSlug(payload: unknown, slug: string): number | null {
  const wanted = slug.trim().toLowerCase();
  if (!wanted) return null;
  for (const record of collectRecords(payload)) {
    const itemSlug = readText(record.slug)?.toLowerCase();
    if (itemSlug !== wanted) continue;
    const id = readProductId(record.id);
    if (id !== undefined) return id;
  }
  return null;
}

async function requestProduct(path: string): Promise<unknown | null> {
  try {
    return await apiRequest<unknown>(path, { auth: false });
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) return null;
    throw error;
  }
}

export async function findProductTypeIdBySlug(slug: string): Promise<number | null> {
  const trimmed = slug.trim();
  if (!trimmed) return null;

  const listed = await requestProduct(
    `/product/products?slug=${encodeURIComponent(trimmed)}`,
  );
  if (!listed || isEmptyProductList(listed)) return null;

  const fromList = productIdMatchingSlug(listed, trimmed);
  if (fromList !== null) return fromList;

  if (!SLUG_PATTERN.test(trimmed)) return null;
  const detail = await requestProduct(
    `/product/products/${encodeURIComponent(trimmed)}`,
  );
  return detail ? productIdMatchingSlug(detail, trimmed) : null;
}

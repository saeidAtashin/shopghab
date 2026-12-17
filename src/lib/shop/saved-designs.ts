import { normalizeIranPhone } from "@/lib/phone";

export type SavedDesignKind = "favorites" | "recent";

export type SavedDesign = {
  slug: string;
  title: string;
  image: string;
  savedAt: number;
};

export type SavedDesignInput = {
  slug: string;
  title: string;
  image?: string;
};

export const SAVED_DESIGNS_EVENT = "shopghab:saved-designs";

const FAVORITES_LIMIT = 80;
const RECENT_LIMIT = 24;

const LIMITS: Record<SavedDesignKind, number> = {
  favorites: FAVORITES_LIMIT,
  recent: RECENT_LIMIT,
};

function canUseStorage(): boolean {
  return typeof window !== "undefined" && typeof window.localStorage !== "undefined";
}

function accountKey(phone: string | undefined | null): string | null {
  if (!phone) return null;
  return normalizeIranPhone(phone);
}

function storageKey(kind: SavedDesignKind, phone: string): string {
  return `shop-saved-${kind}:${phone}`;
}

function normalizeItem(value: unknown): SavedDesign | null {
  if (!value || typeof value !== "object") return null;
  const record = value as Record<string, unknown>;
  if (typeof record.slug !== "string" || !record.slug.trim()) return null;
  if (typeof record.title !== "string" || !record.title.trim()) return null;
  const image = typeof record.image === "string" ? record.image : "";
  const savedAt =
    typeof record.savedAt === "number" && Number.isFinite(record.savedAt)
      ? record.savedAt
      : Date.now();
  return {
    slug: record.slug.trim(),
    title: record.title.trim(),
    image,
    savedAt,
  };
}

function readList(kind: SavedDesignKind, phone: string): SavedDesign[] {
  if (!canUseStorage()) return [];
  try {
    const raw = window.localStorage.getItem(storageKey(kind, phone));
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return [];
    return parsed
      .map(normalizeItem)
      .filter((item): item is SavedDesign => item !== null)
      .slice(0, LIMITS[kind]);
  } catch {
    return [];
  }
}

function writeList(kind: SavedDesignKind, phone: string, items: SavedDesign[]): void {
  if (!canUseStorage()) return;
  try {
    window.localStorage.setItem(
      storageKey(kind, phone),
      JSON.stringify(items.slice(0, LIMITS[kind])),
    );
  } catch {
    return;
  }
  window.dispatchEvent(new CustomEvent(SAVED_DESIGNS_EVENT));
}

function toSaved(input: SavedDesignInput): SavedDesign | null {
  const slug = input.slug.trim();
  const title = input.title.trim();
  if (!slug || !title) return null;
  return {
    slug,
    title,
    image: input.image?.trim() ?? "",
    savedAt: Date.now(),
  };
}

export function readSavedDesigns(
  kind: SavedDesignKind,
  phone: string | undefined | null,
): SavedDesign[] {
  const key = accountKey(phone);
  if (!key) return [];
  return readList(kind, key);
}

export function isFavorite(phone: string | undefined | null, slug: string): boolean {
  return readSavedDesigns("favorites", phone).some((item) => item.slug === slug);
}

export function toggleFavorite(
  phone: string | undefined | null,
  input: SavedDesignInput,
): boolean {
  const key = accountKey(phone);
  const item = toSaved(input);
  if (!key || !item) return false;
  const current = readList("favorites", key);
  const exists = current.some((entry) => entry.slug === item.slug);
  const next = exists
    ? current.filter((entry) => entry.slug !== item.slug)
    : [item, ...current.filter((entry) => entry.slug !== item.slug)];
  writeList("favorites", key, next);
  return !exists;
}

export function removeSavedDesign(
  kind: SavedDesignKind,
  phone: string | undefined | null,
  slug: string,
): void {
  const key = accountKey(phone);
  if (!key || !slug) return;
  const next = readList(kind, key).filter((item) => item.slug !== slug);
  writeList(kind, key, next);
}

export function rememberDesign(
  phone: string | undefined | null,
  input: SavedDesignInput,
): void {
  const key = accountKey(phone);
  const item = toSaved(input);
  if (!key || !item) return;
  const rest = readList("recent", key).filter((entry) => entry.slug !== item.slug);
  writeList("recent", key, [item, ...rest]);
}

import { z } from "zod";

export const landingCardStyleSchema = z.enum(["glass", "bento", "editorial", "ticket"]);
export const landingBannerSourceSchema = z.enum(["mockup", "original"]);

const bannerIdSchema = z.string().min(1).max(80);

export function cleanBannerMap(value: unknown): Record<string, string> | undefined {
  if (!value || typeof value !== "object" || Array.isArray(value)) return undefined;
  const banners: Record<string, string> = {};
  for (const [key, item] of Object.entries(value)) {
    const parsed = bannerIdSchema.safeParse(item);
    if (!bannerIdSchema.safeParse(key).success || !parsed.success) continue;
    banners[key] = parsed.data;
  }
  return Object.keys(banners).length > 0 ? banners : undefined;
}

export function cleanBannerSourceMap(value: unknown): Record<string, LandingBannerSource> | undefined {
  if (!value || typeof value !== "object" || Array.isArray(value)) return undefined;
  const sources: Record<string, LandingBannerSource> = {};
  for (const [key, item] of Object.entries(value)) {
    const parsed = landingBannerSourceSchema.safeParse(item);
    if (!bannerIdSchema.safeParse(key).success || !parsed.success) continue;
    sources[key] = parsed.data;
  }
  return Object.keys(sources).length > 0 ? sources : undefined;
}

export const landingSectionSchema = z.object({
  visible: z.boolean(),
  style: landingCardStyleSchema,
  itemIds: z.array(z.string()).optional(),
  banners: z.preprocess(cleanBannerMap, z.record(bannerIdSchema, bannerIdSchema).optional()).optional(),
  bannerSources: z
    .preprocess(cleanBannerSourceMap, z.record(bannerIdSchema, landingBannerSourceSchema).optional())
    .optional(),
});

export const LANDING_BLOCK_IDS = [
  "designs",
  "filmstrip",
  "categories",
  "recent",
  "collections",
  "features",
] as const;

export const landingBlockIdSchema = z.enum(LANDING_BLOCK_IDS);

export const landingToggleSchema = z.object({
  visible: z.boolean(),
});

export const landingDesignsSchema = z.object({
  visible: z.boolean(),
  limit: z.number().int().min(4).max(48),
});

export const landingSectionsSchema = z.object({
  order: z.array(landingBlockIdSchema).length(LANDING_BLOCK_IDS.length),
  designs: landingDesignsSchema,
  filmstrip: landingToggleSchema,
  recent: landingToggleSchema,
  categories: landingSectionSchema,
  features: landingSectionSchema,
  collections: landingSectionSchema,
});

export type LandingCardStyle = z.infer<typeof landingCardStyleSchema>;
export type LandingBannerSource = z.infer<typeof landingBannerSourceSchema>;
export type LandingSectionSetting = z.infer<typeof landingSectionSchema>;
export type LandingBlockId = z.infer<typeof landingBlockIdSchema>;
export type LandingSections = z.infer<typeof landingSectionsSchema>;
export type LandingSectionKey = "categories" | "features" | "collections";

export const LANDING_CARD_STYLES: { id: LandingCardStyle; label: string }[] = [
  { id: "glass", label: "شیشه‌ای" },
  { id: "bento", label: "بنتو" },
  { id: "editorial", label: "ادیتوریال" },
  { id: "ticket", label: "بلیت" },
];

export const LANDING_SECTION_COPY: Record<
  LandingSectionKey,
  { title: string; description: string }
> = {
  categories: {
    title: "دسته‌ها",
    description: "تم‌های فروش قاب موبایل را در شاپ قاب بر اساس موضوع ببین.",
  },
  features: {
    title: "ویژگی‌ها",
    description: "رنگ، سبک بصری و حال‌وهوا را جدا از دسته انتخاب کن.",
  },
  collections: {
    title: "کالکشن‌ها",
    description: "فهرست‌های منتخب فروشگاه برای هدیه، فصل و مناسبت.",
  },
};

export const DEFAULT_LANDING_ORDER: LandingBlockId[] = [...LANDING_BLOCK_IDS];

export const DEFAULT_LANDING_SECTIONS: LandingSections = {
  order: DEFAULT_LANDING_ORDER,
  designs: { visible: true, limit: 20 },
  filmstrip: { visible: true },
  recent: { visible: true },
  categories: { visible: true, style: "bento" },
  features: { visible: true, style: "glass" },
  collections: { visible: true, style: "ticket" },
};

const BLOCK_LABELS: Record<LandingBlockId, string> = {
  designs: "طرح‌ها",
  filmstrip: "کاروسل قاب",
  categories: "دسته‌های منتخب",
  recent: "قبلاً مشاهده‌شده",
  collections: "کالکشن‌ها",
  features: "ویژگی‌ها",
};

export function landingBlockLabel(id: LandingBlockId): string {
  return BLOCK_LABELS[id];
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}

export function normalizeLandingOrder(value: unknown): LandingBlockId[] {
  const seen = new Set<LandingBlockId>();
  const order: LandingBlockId[] = [];
  const source = Array.isArray(value) ? value : DEFAULT_LANDING_ORDER;
  for (const item of source) {
    const parsed = landingBlockIdSchema.safeParse(item);
    if (!parsed.success || seen.has(parsed.data)) continue;
    seen.add(parsed.data);
    order.push(parsed.data);
  }
  for (const id of DEFAULT_LANDING_ORDER) {
    if (!seen.has(id)) order.push(id);
  }
  return order;
}

export function normalizeLandingDesigns(value: unknown): LandingSections["designs"] {
  const record = isRecord(value) ? value : {};
  const limit = record.limit;
  const clamped =
    typeof limit === "number" && Number.isInteger(limit) ? Math.min(48, Math.max(4, limit)) : 20;
  return {
    visible: typeof record.visible === "boolean" ? record.visible : true,
    limit: clamped,
  };
}

function normalizeToggle(value: unknown, fallback: boolean): { visible: boolean } {
  if (isRecord(value) && typeof value.visible === "boolean") return { visible: value.visible };
  return { visible: fallback };
}

export function defaultBannerSource(section: LandingSectionKey): LandingBannerSource {
  return section === "categories" ? "original" : "mockup";
}

export function parseLandingSections(value: unknown): LandingSections {
  const record = isRecord(value) ? value : {};
  const parsed = landingSectionsSchema.safeParse({
    ...DEFAULT_LANDING_SECTIONS,
    ...record,
    order: normalizeLandingOrder(record.order),
    designs: normalizeLandingDesigns(record.designs),
    filmstrip: normalizeToggle(record.filmstrip, true),
    recent: normalizeToggle(record.recent, true),
  });
  if (!parsed.success) return structuredClone(DEFAULT_LANDING_SECTIONS);
  for (const key of ["categories", "features", "collections"] as const) {
    const section = parsed.data[key];
    if (!section.banners) delete section.banners;
    if (!section.bannerSources) delete section.bannerSources;
  }
  return parsed.data;
}

export function selectLandingItems<T extends { id: string }>(
  items: T[],
  itemIds: string[] | undefined,
): T[] {
  if (itemIds === undefined) return items;
  const byId = new Map(items.map((item) => [item.id, item]));
  const seen = new Set<string>();
  const selected: T[] = [];
  for (const id of itemIds) {
    if (seen.has(id)) continue;
    seen.add(id);
    const item = byId.get(id);
    if (item) selected.push(item);
  }
  return selected;
}

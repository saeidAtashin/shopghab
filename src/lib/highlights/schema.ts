import { z } from "zod";

const highlightIdSchema = z.string().regex(/^hl_[a-f0-9]{12}$/);
const slideIdSchema = z.string().regex(/^sl_[a-f0-9]{12}$/);
const webpSrcSchema = z
  .string()
  .regex(/^\/highlights\/[a-z0-9]+(?:[_-][a-z0-9]+)*\.webp$/, "مسیر عکس نامعتبر است");
const videoSrcSchema = z
  .string()
  .regex(/^\/highlights\/[a-z0-9]+(?:[_-][a-z0-9]+)*\.(mp4|webm)$/, "مسیر ویدیو نامعتبر است");

const durationSchema = z.number().int().min(1000).max(15000);
const ctaLabelSchema = z.string().trim().max(40);

export const highlightShapeSchema = z.enum(["circle", "oval", "triangle", "diamond", "hexagon", "squircle"]);

const highlightShapeField = z.preprocess(
  (value) => (highlightShapeSchema.safeParse(value).success ? value : undefined),
  highlightShapeSchema.optional().default("circle"),
);

export const highlightLinkSchema = z.discriminatedUnion("type", [
  z.object({ type: z.literal("none") }).strict(),
  z
    .object({
      type: z.literal("design"),
      designId: z
        .string()
        .trim()
        .min(1)
        .max(80)
        .regex(/^[A-Za-z0-9_-]+$/),
    })
    .strict(),
  z
    .object({
      type: z.literal("page"),
      href: z
        .string()
        .trim()
        .min(1)
        .max(200)
        .regex(/^\/(?!\/)[A-Za-z0-9/_-]*$/, "مسیر صفحه نامعتبر است"),
    })
    .strict(),
]);

const slideFields = {
  id: slideIdSchema,
  link: highlightLinkSchema,
  durationMs: durationSchema.optional(),
  ctaLabel: ctaLabelSchema.optional(),
};

export const highlightSlideSchema = z.discriminatedUnion("kind", [
  z.object({ ...slideFields, kind: z.literal("image"), src: webpSrcSchema }).strict(),
  z.object({ ...slideFields, kind: z.literal("banner"), src: webpSrcSchema }).strict(),
  z.object({ ...slideFields, kind: z.literal("video"), src: videoSrcSchema }).strict(),
]);

export const highlightSchema = z
  .object({
    id: highlightIdSchema,
    title: z.string().trim().min(1, "عنوان الزامی است").max(24, "عنوان حداکثر ۲۴ نویسه است"),
    coverSrc: webpSrcSchema,
    shape: highlightShapeField,
    enabled: z.boolean(),
    slides: z.array(highlightSlideSchema).max(10, "هر هایلایت حداکثر ۱۰ اسلاید دارد"),
  })
  .strict();

export const highlightsDocumentSchema = z
  .object({
    highlights: z.array(highlightSchema).max(20, "حداکثر ۲۰ هایلایت مجاز است"),
  })
  .strict();

export type HighlightShape = z.infer<typeof highlightShapeSchema>;
export type HighlightLink = z.infer<typeof highlightLinkSchema>;
export type HighlightSlide = z.infer<typeof highlightSlideSchema>;
export type Highlight = z.infer<typeof highlightSchema>;
export type HighlightDocument = z.infer<typeof highlightsDocumentSchema>;

export const HIGHLIGHT_SHAPES: { id: HighlightShape; label: string }[] = [
  { id: "circle", label: "دایره" },
  { id: "oval", label: "بیضی" },
  { id: "triangle", label: "مثلث" },
  { id: "diamond", label: "لوزی" },
  { id: "hexagon", label: "شش‌ضلعی" },
  { id: "squircle", label: "مربع نرم" },
];

export const EMPTY_HIGHLIGHTS: HighlightDocument = { highlights: [] };

export function parseHighlights(value: unknown): HighlightDocument {
  const parsed = highlightsDocumentSchema.safeParse(value);
  if (!parsed.success) return { highlights: [] };
  return parsed.data;
}

export function createHighlightId(): string {
  return `hl_${randomHex(12)}`;
}

export function createSlideId(): string {
  return `sl_${randomHex(12)}`;
}

function randomHex(length: number): string {
  const bytes = new Uint8Array(length / 2);
  crypto.getRandomValues(bytes);
  return [...bytes].map((byte) => byte.toString(16).padStart(2, "0")).join("");
}

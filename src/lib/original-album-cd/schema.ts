import { z } from "zod";

export const albumCdStatusSchema = z.enum(["draft", "published", "archived"]);

export const albumCdSlugSchema = z
  .string()
  .trim()
  .regex(/^[a-z0-9]+(?:[_-][a-z0-9]+)*$/, "اسلاگ فقط می‌تواند شامل حروف کوچک، عدد، خط تیره و زیرخط باشد");

export const albumCdAssetPathSchema = z
  .string()
  .trim()
  .refine(
    (value) => value === "" || (value.startsWith("/original-album-cd/") && !value.includes("..")),
    "مسیر تصویر باید داخل /original-album-cd/ باشد",
  );

export const albumCdMockupSchema = z.object({
  templateId: z.string(),
  imagePath: albumCdAssetPathSchema,
  thumbPath: albumCdAssetPathSchema,
});

export const albumCdProductSchema = z.object({
  id: z.string().min(1),
  sourceKey: z.string(),
  designId: z.string().default(""),
  title: z.string(),
  slug: z.string(),
  shortDescription: z.string(),
  description: z.string(),
  price: z.number().int().min(0),
  sampleImagePath: z.string(),
  sampleThumbPath: z.string(),
  originalImagePath: z.string(),
  originalThumbPath: z.string(),
  gallery: z.array(z.string()),
  mockups: z.array(albumCdMockupSchema).default([]),
  alt: z.string(),
  seoTitle: z.string(),
  seoDescription: z.string(),
  status: albumCdStatusSchema,
  sortOrder: z.number(),
  createdAt: z.string(),
  updatedAt: z.string(),
  publishedAt: z.string().nullable(),
});

export const albumCdCatalogSchema = z.object({
  version: z.literal(1),
  products: z.array(albumCdProductSchema),
});

export const albumCdWriteSchema = z.object({
  title: z.string().trim().min(1, "عنوان الزامی است").max(200),
  slug: albumCdSlugSchema,
  shortDescription: z.string().trim().max(400),
  description: z.string().trim().max(8000),
  price: z.number().int().min(0).max(1_000_000_000),
  sampleImagePath: albumCdAssetPathSchema,
  sampleThumbPath: albumCdAssetPathSchema,
  originalImagePath: albumCdAssetPathSchema,
  originalThumbPath: albumCdAssetPathSchema,
  gallery: z.array(albumCdAssetPathSchema).max(12),
  alt: z.string().trim().max(300),
  seoTitle: z.string().trim().max(200),
  seoDescription: z.string().trim().max(320),
  status: albumCdStatusSchema,
  sortOrder: z.number().int().min(0).max(1_000_000),
});

export const albumCdStatusPatchSchema = z
  .object({
    status: albumCdStatusSchema,
  })
  .strict();

export type AlbumCdStatus = z.infer<typeof albumCdStatusSchema>;
export type AlbumCdMockup = z.infer<typeof albumCdMockupSchema>;
export type AlbumCdProduct = z.infer<typeof albumCdProductSchema>;
export type AlbumCdCatalog = z.infer<typeof albumCdCatalogSchema>;
export type AlbumCdWriteInput = z.infer<typeof albumCdWriteSchema>;

export const EMPTY_ALBUM_CD_CATALOG: AlbumCdCatalog = {
  version: 1,
  products: [],
};

export function parseAlbumCdCatalog(input: unknown): AlbumCdCatalog {
  return albumCdCatalogSchema.parse(input);
}

export function albumCdHeroImage(product: AlbumCdProduct): string {
  return product.sampleImagePath || product.originalImagePath;
}

export function albumCdHeroThumb(product: AlbumCdProduct): string {
  return product.sampleThumbPath || product.sampleImagePath || product.originalThumbPath || product.originalImagePath;
}

export function albumCdHasImage(product: AlbumCdProduct): boolean {
  return Boolean(albumCdHeroImage(product));
}

export function albumCdGalleryImages(product: AlbumCdProduct): { src: string; thumb: string }[] {
  const frames: { src: string; thumb: string }[] = [];
  const add = (src: string, thumb?: string) => {
    if (!src || frames.some((frame) => frame.src === src)) return;
    frames.push({ src, thumb: thumb || src });
  };

  add(albumCdHeroImage(product), albumCdHeroThumb(product));
  for (const mockup of product.mockups) add(mockup.imagePath, mockup.thumbPath);
  add(product.originalImagePath, product.originalThumbPath);
  for (const path of product.gallery) add(path);
  return frames;
}

export function slugifyAlbumCd(value: string): string {
  return value
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

import { readCatalog } from "@/lib/catalog/store";
import type { DesignRecord } from "@/lib/catalog/schema";

import { upsertGeneratedAlbumCdProduct } from "./logic";
import { albumCdArtworkFile, renderAlbumCdMockup, writeAlbumCdMockupFiles } from "./mockup-render";
import { prepareAllAlbumCdTemplates, readPreparedAlbumCdTemplates } from "./mockup-prepare";
import { mutateAlbumCdCatalog, readAlbumCdCatalog } from "./store";

export type AlbumCdGenerateOptions = {
  slugs?: string[];
  all?: boolean;
  missing?: boolean;
  limit?: number;
  publish?: boolean;
  prepareIfNeeded?: boolean;
};

export type AlbumCdGenerateReport = {
  prepared: number;
  designs: number;
  written: number;
  skipped: number;
  errors: { slug: string; error: string }[];
};

function publishedDesigns(): DesignRecord[] {
  return readCatalog()
    .designs.filter((design) => design.status === "published" && design.imagePath)
    .sort((a, b) => a.title.localeCompare(b.title, "fa"));
}

function designsForGenerate(options: AlbumCdGenerateOptions): DesignRecord[] {
  const published = publishedDesigns();
  if (options.slugs?.length) {
    const wanted = new Set(options.slugs);
    return published.filter((design) => wanted.has(design.slug) || wanted.has(design.id));
  }

  const existing = new Set(
    readAlbumCdCatalog()
      .products.filter((product) => product.designId && product.mockups.length > 0)
      .map((product) => product.designId),
  );
  const pool = options.missing === false || options.all ? published : published.filter((design) => !existing.has(design.id));
  const limit = options.all ? pool.length : Math.max(1, options.limit ?? 5);
  return pool.slice(0, limit);
}

export async function generateAlbumCdMockups(options: AlbumCdGenerateOptions = {}): Promise<AlbumCdGenerateReport> {
  let templates = readPreparedAlbumCdTemplates();
  if (templates.length === 0 && options.prepareIfNeeded !== false) {
    templates = await prepareAllAlbumCdTemplates();
  }
  if (templates.length === 0) {
    throw new Error("قالب موکاپ سی‌دی آماده نیست. ابتدا PSDها را prepare کنید.");
  }

  const designs = designsForGenerate(options);
  const report: AlbumCdGenerateReport = {
    prepared: templates.length,
    designs: 0,
    written: 0,
    skipped: 0,
    errors: [],
  };

  for (const design of designs) {
    const artwork = albumCdArtworkFile(design.imagePath);
    if (!artwork) {
      report.skipped += 1;
      report.errors.push({ slug: design.slug, error: "فایل طرح پیدا نشد" });
      continue;
    }

    try {
      const mockups = [];
      for (const template of templates) {
        const image = await renderAlbumCdMockup(template, artwork);
        mockups.push(await writeAlbumCdMockupFiles(design.slug, template.id, image));
        report.written += 1;
      }

      await mutateAlbumCdCatalog((catalog) => {
        const upserted = upsertGeneratedAlbumCdProduct(catalog, {
          designId: design.id,
          title: design.title,
          slug: design.slug,
          shortDescription: `${design.title} — چاپ روی سی‌دی، قاب و داخل قاب.`,
          description: `${design.title} با طرح آماده برای چاپ روی دیسک، روی قاب و داخل قاب سی‌دی.`,
          alt: `${design.title} روی قاب و سی‌دی`,
          mockups,
          publish: options.publish !== false,
        });
        return { catalog: upserted.catalog, result: upserted.product };
      });
      report.designs += 1;
    } catch (error) {
      report.errors.push({
        slug: design.slug,
        error: error instanceof Error ? error.message : "ساخت موکاپ انجام نشد",
      });
    }
  }

  return report;
}

export function albumCdGenerateStatus() {
  const published = publishedDesigns();
  const generated = readAlbumCdCatalog().products.filter((product) => product.designId && product.mockups.length > 0);
  const generatedIds = new Set(generated.map((product) => product.designId));
  return {
    prepared: readPreparedAlbumCdTemplates().length,
    publishedDesigns: published.length,
    generated: generated.length,
    missing: published.filter((design) => !generatedIds.has(design.id)).length,
  };
}

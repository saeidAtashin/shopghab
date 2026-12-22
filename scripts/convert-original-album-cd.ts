import { existsSync, mkdirSync, readdirSync, statSync, writeFileSync } from "node:fs";
import { join } from "node:path";

import sharp from "sharp";

import { slugifyAlbumCd } from "../src/lib/original-album-cd/schema";
import { upsertImportedAlbumCdProduct } from "../src/lib/original-album-cd/logic";
import { mutateAlbumCdCatalog, readAlbumCdCatalog } from "../src/lib/original-album-cd/store";

const SOURCE_DIR = join(process.cwd(), "original-album-cd-source");
const OUTPUT_DIR = join(process.cwd(), "public", "original-album-cd");
const IMAGE_NAMES = {
  sample: ["sample.jpg", "sample.jpeg", "sample.png", "sample.webp"],
  original: ["original.jpg", "original.jpeg", "original.png", "original.webp"],
};

function findImage(folder: string, names: string[]): string | null {
  for (const name of names) {
    const path = join(folder, name);
    if (existsSync(path) && statSync(path).isFile()) return path;
  }
  return null;
}

async function writeWebp(sourcePath: string, slug: string, kind: "sample" | "original") {
  const imageName = kind === "sample" ? `${slug}.webp` : `${slug}.original.webp`;
  const thumbName = kind === "sample" ? `${slug}.thumb.webp` : `${slug}.original.thumb.webp`;
  const image = await sharp(sourcePath, { failOn: "error" })
    .rotate()
    .resize({ width: 2000, height: 2000, fit: "inside", withoutEnlargement: true })
    .webp({ quality: 82 })
    .toBuffer();
  const thumb = await sharp(image).resize(480, 480, { fit: "inside" }).webp({ quality: 75 }).toBuffer();
  writeFileSync(join(OUTPUT_DIR, imageName), image);
  writeFileSync(join(OUTPUT_DIR, thumbName), thumb);
  return {
    imagePath: `/original-album-cd/${imageName}`,
    thumbPath: `/original-album-cd/${thumbName}`,
  };
}

async function main(): Promise<void> {
  if (!existsSync(SOURCE_DIR)) {
    console.log("original-album-cd-source was not found. Nothing was imported.");
    return;
  }

  mkdirSync(OUTPUT_DIR, { recursive: true });
  const folders = readdirSync(SOURCE_DIR).filter((name) => {
    if (name === "README.md") return false;
    return statSync(join(SOURCE_DIR, name)).isDirectory();
  });

  if (folders.length === 0) {
    console.log("No product folders in original-album-cd-source. Catalog was left unchanged.");
    return;
  }

  let created = 0;
  let updated = 0;
  let skipped = 0;

  for (const folder of folders) {
    const sourceKey = folder.trim();
    const folderPath = join(SOURCE_DIR, sourceKey);
    const samplePath = findImage(folderPath, IMAGE_NAMES.sample);
    const originalPath = findImage(folderPath, IMAGE_NAMES.original);
    if (!samplePath && !originalPath) {
      console.warn(
        `${sourceKey}: no sample/original JPG, PNG, or WebP. Skipped. Jewel-case PSDs are mockup templates; run npm run mockups:prepare-cd.`,
      );
      skipped += 1;
      continue;
    }

    const slugBase = slugifyAlbumCd(sourceKey) || `album-${sourceKey.length}`;
    const existing = readAlbumCdCatalog().products.find((product) => product.sourceKey === sourceKey);
    const slug = existing?.slug || slugBase;
    const sample = samplePath ? await writeWebp(samplePath, slug, "sample") : null;
    const original = originalPath ? await writeWebp(originalPath, slug, "original") : null;

    const result = await mutateAlbumCdCatalog((catalog) => {
      const upserted = upsertImportedAlbumCdProduct(catalog, sourceKey, {
        sampleImagePath: sample?.imagePath ?? "",
        sampleThumbPath: sample?.thumbPath ?? "",
        originalImagePath: original?.imagePath ?? "",
        originalThumbPath: original?.thumbPath ?? "",
      });
      return { catalog: upserted.catalog, result: upserted };
    });

    if (result.created) created += 1;
    else updated += 1;
    console.log(`${sourceKey}: ${result.created ? "draft created" : "images refreshed"} as ${result.product.slug}`);
  }

  console.log(`Imported album CD sources. created=${created} updated=${updated} skipped=${skipped}`);
}

void main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
});

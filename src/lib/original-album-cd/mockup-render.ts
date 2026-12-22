import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

import sharp from "sharp";

import { applyLinearBurn } from "@/lib/mockups/composite";
import type { OverlayBlend } from "@/lib/mockups/types";
import { warpImage } from "@/lib/mockups/warp";

import { albumCdPreparedRoot } from "./mockup-prepare";
import type { AlbumCdPreparedSlot, AlbumCdPreparedTemplate } from "./mockup-types";

export type AlbumCdRenderedMockup = {
  templateId: string;
  imagePath: string;
  thumbPath: string;
};

function publicMockupDir(designSlug: string, cwd = process.cwd()): string {
  return join(cwd, "public", "original-album-cd", "mockups", designSlug);
}

async function clipPlate(plate: Buffer, clip: Buffer): Promise<Buffer> {
  return sharp(plate).composite([{ input: clip, blend: "dest-in" }]).png().toBuffer();
}

async function blendPlate(base: Buffer, plate: Buffer, blend: OverlayBlend): Promise<Buffer> {
  if (blend === "linear-burn") return applyLinearBurn(base, plate);
  return sharp(base)
    .composite([{ input: plate, blend: blend === "normal" ? "over" : blend }])
    .png()
    .toBuffer();
}

async function slotArtwork(artworkPath: string, slot: AlbumCdPreparedSlot, template: AlbumCdPreparedTemplate, maskPath: string): Promise<Buffer> {
  const texture = await sharp(artworkPath)
    .rotate()
    .ensureAlpha()
    .resize(slot.width, slot.height, { fit: "cover", position: "centre" })
    .raw()
    .toBuffer({ resolveWithObject: true });
  const warped = warpImage(
    { data: texture.data, width: texture.info.width, height: texture.info.height },
    slot.quad,
    template.width,
    template.height,
  );
  const plate = await sharp(warped.data, {
    raw: { width: warped.width, height: warped.height, channels: 4 },
  })
    .png()
    .toBuffer();
  return clipPlate(plate, readFileSync(maskPath));
}

export async function renderAlbumCdMockup(
  template: AlbumCdPreparedTemplate,
  artworkPath: string,
  cwd = process.cwd(),
): Promise<Buffer> {
  const dir = join(albumCdPreparedRoot(cwd), template.id);
  let canvas = await sharp({
    create: {
      width: template.width,
      height: template.height,
      channels: 4,
      background: { r: 0, g: 0, b: 0, alpha: 0 },
    },
  })
    .png()
    .toBuffer();

  const slots = new Map(template.slots.map((slot) => [slot.id, slot]));
  for (const item of template.stack) {
    if (item.type === "plate") {
      const plate = readFileSync(join(dir, item.plate.path));
      canvas = await blendPlate(canvas, plate, item.plate.blend);
      continue;
    }
    const slot = slots.get(item.slotId);
    if (!slot) continue;
    const art = await slotArtwork(artworkPath, slot, template, join(dir, slot.maskPath));
    canvas = await blendPlate(canvas, art, "normal");
  }

  return sharp(canvas).webp({ quality: 82 }).toBuffer();
}

export async function writeAlbumCdMockupFiles(
  designSlug: string,
  templateId: string,
  image: Buffer,
  cwd = process.cwd(),
): Promise<AlbumCdRenderedMockup> {
  const dir = publicMockupDir(designSlug, cwd);
  mkdirSync(dir, { recursive: true });
  const imageName = `${templateId}.webp`;
  const thumbName = `${templateId}.thumb.webp`;
  const thumb = await sharp(image).resize(480, 480, { fit: "inside" }).webp({ quality: 75 }).toBuffer();
  writeFileSync(join(dir, imageName), image);
  writeFileSync(join(dir, thumbName), thumb);
  return {
    templateId,
    imagePath: `/original-album-cd/mockups/${designSlug}/${imageName}`,
    thumbPath: `/original-album-cd/mockups/${designSlug}/${thumbName}`,
  };
}

export function albumCdArtworkFile(imagePath: string, cwd = process.cwd()): string | null {
  if (!imagePath.startsWith("/") || imagePath.includes("..")) return null;
  const file = join(cwd, "public", imagePath.slice(1));
  return existsSync(file) ? file : null;
}

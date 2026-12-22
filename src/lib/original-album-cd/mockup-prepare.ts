import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

import { initializeCanvas, readPsd, type Layer, type LayerMaskData, type PixelData } from "ag-psd";
import sharp from "sharp";

import { applyLinearBurn } from "@/lib/mockups/composite";
import { placementCorners } from "@/lib/mockups/placement";
import { overlayBlend } from "@/lib/mockups/stack";
import type { OverlayBlend, Point } from "@/lib/mockups/types";

import {
  albumCdSlotId,
  albumCdTemplateId,
  type AlbumCdPreparedItem,
  type AlbumCdPreparedSlot,
  type AlbumCdPreparedTemplate,
  type AlbumCdSlotId,
} from "./mockup-types";

const MAX_EDGE = 1600;

initializeCanvas(
  (width, height) => {
    throw new Error(`Canvas ${width}x${height} is not available`);
  },
  (width, height) =>
    ({
      width,
      height,
      data: new Uint8ClampedArray(width * height * 4),
    }) as ImageData,
);

type Size = { width: number; height: number };

type WalkState = {
  plates: { png: Buffer; blend: OverlayBlend }[];
  slots: Map<AlbumCdSlotId, { layer: Layer; mask: Buffer; width: number; height: number; quad: [Point, Point, Point, Point] }>;
  stack: Array<{ type: "plate"; index: number } | { type: "slot"; slotId: AlbumCdSlotId }>;
};

export function albumCdSourceRoot(cwd = process.cwd()): string {
  return join(cwd, "original-album-cd-source");
}

export function albumCdPreparedRoot(cwd = process.cwd()): string {
  return join(albumCdSourceRoot(cwd), "prepared");
}

function outputSize(width: number, height: number): Size {
  const scale = MAX_EDGE / Math.max(width, height);
  return {
    width: Math.max(1, Math.round(width * scale)),
    height: Math.max(1, Math.round(height * scale)),
  };
}

function pixelChannels(image: PixelData): 1 | 3 | 4 {
  const channels = image.data.length / (image.width * image.height);
  if (channels !== 1 && channels !== 3 && channels !== 4) {
    throw new Error(`Unexpected pixel layout ${image.width}x${image.height}`);
  }
  return channels;
}

function layerOpacity(layer: Layer): number {
  const value = layer.opacity;
  if (value === undefined) return 1;
  if (value > 1) return Math.min(1, value / 255);
  return Math.max(0, Math.min(1, value));
}

async function emptyCanvas(size: Size): Promise<Buffer> {
  return sharp({
    create: { width: size.width, height: size.height, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } },
  })
    .png()
    .toBuffer();
}

async function pixelsToPng(image: PixelData): Promise<Buffer> {
  const channels = pixelChannels(image);
  let pipeline = sharp(Buffer.from(image.data), {
    raw: { width: image.width, height: image.height, channels },
  });
  if (channels !== 4) pipeline = pipeline.ensureAlpha();
  return pipeline.png().toBuffer();
}

async function placeOnCanvas(image: Buffer, size: Size, left: number, top: number): Promise<Buffer> {
  const meta = await sharp(image).metadata();
  const width = meta.width ?? 0;
  const height = meta.height ?? 0;
  let srcLeft = 0;
  let srcTop = 0;
  let srcWidth = width;
  let srcHeight = height;
  let destLeft = Math.round(left);
  let destTop = Math.round(top);
  if (destLeft < 0) {
    srcLeft = -destLeft;
    srcWidth -= srcLeft;
    destLeft = 0;
  }
  if (destTop < 0) {
    srcTop = -destTop;
    srcHeight -= srcTop;
    destTop = 0;
  }
  if (destLeft + srcWidth > size.width) srcWidth = size.width - destLeft;
  if (destTop + srcHeight > size.height) srcHeight = size.height - destTop;
  const canvas = sharp({
    create: { width: size.width, height: size.height, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } },
  });
  if (srcWidth < 1 || srcHeight < 1) return canvas.png().toBuffer();
  const extracted = await sharp(image)
    .extract({ left: srcLeft, top: srcTop, width: srcWidth, height: srcHeight })
    .png()
    .toBuffer();
  return canvas.composite([{ input: extracted, left: destLeft, top: destTop }]).png().toBuffer();
}

function maskValue(image: PixelData, pixel: number): number {
  const channels = pixelChannels(image);
  if (channels === 1) return image.data[pixel] ?? 0;
  if (channels === 3) return image.data[pixel * 3] ?? 0;
  const alpha = image.data[pixel * 4 + 3] ?? 255;
  const red = image.data[pixel * 4] ?? 0;
  return alpha < 250 ? alpha : red;
}

async function maskToCanvas(mask: LayerMaskData, size: Size, layer?: Layer): Promise<Buffer> {
  const fallback = mask.defaultColor ?? 0;
  const data = Buffer.alloc(size.width * size.height * 4, 255);
  for (let pixel = 0; pixel < size.width * size.height; pixel += 1) data[pixel * 4 + 3] = fallback;
  if (mask.imageData) {
    const image = mask.imageData;
    const originX = (mask.positionRelativeToLayer ? (layer?.left ?? 0) : 0) + (mask.left ?? 0);
    const originY = (mask.positionRelativeToLayer ? (layer?.top ?? 0) : 0) + (mask.top ?? 0);
    for (let y = 0; y < image.height; y += 1) {
      for (let x = 0; x < image.width; x += 1) {
        const destX = originX + x;
        const destY = originY + y;
        if (destX < 0 || destY < 0 || destX >= size.width || destY >= size.height) continue;
        data[(destY * size.width + destX) * 4 + 3] = maskValue(image, y * image.width + x);
      }
    }
  }
  return sharp(data, { raw: { width: size.width, height: size.height, channels: 4 } }).png().toBuffer();
}

async function clipPlate(plate: Buffer, clip: Buffer): Promise<Buffer> {
  return sharp(plate).composite([{ input: clip, blend: "dest-in" }]).png().toBuffer();
}

async function alphaMask(plate: Buffer): Promise<Buffer> {
  const { data, info } = await sharp(plate).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const mask = Buffer.alloc(info.width * info.height * 4, 255);
  for (let pixel = 0; pixel < info.width * info.height; pixel += 1) mask[pixel * 4 + 3] = data[pixel * 4 + 3] ?? 0;
  return sharp(mask, { raw: { width: info.width, height: info.height, channels: 4 } }).png().toBuffer();
}

async function applyOpacity(plate: Buffer, opacity: number): Promise<Buffer> {
  if (opacity >= 0.999) return plate;
  const { data, info } = await sharp(plate).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  for (let pixel = 0; pixel < info.width * info.height; pixel += 1) {
    data[pixel * 4 + 3] = Math.round((data[pixel * 4 + 3] ?? 0) * opacity);
  }
  return sharp(data, { raw: { width: info.width, height: info.height, channels: 4 } }).png().toBuffer();
}

async function blendPlate(base: Buffer, plate: Buffer, blend: OverlayBlend): Promise<Buffer> {
  if (blend === "linear-burn") return applyLinearBurn(base, plate);
  return sharp(base)
    .composite([{ input: plate, blend: blend === "normal" ? "over" : blend }])
    .png()
    .toBuffer();
}

async function withLayerMask(plate: Buffer, layer: Layer, ancestors: Buffer[], size: Size): Promise<Buffer> {
  let next = plate;
  if (layer.mask?.imageData && !layer.mask.disabled) {
    next = await clipPlate(next, await maskToCanvas(layer.mask, size, layer));
  }
  for (const mask of ancestors) next = await clipPlate(next, mask);
  return applyOpacity(next, layerOpacity(layer));
}

async function rasterize(layer: Layer, ancestors: Buffer[], size: Size): Promise<Buffer | null> {
  if (!layer.imageData) return null;
  const placed = await placeOnCanvas(await pixelsToPng(layer.imageData), size, layer.left ?? 0, layer.top ?? 0);
  return withLayerMask(placed, layer, ancestors, size);
}

async function ancestorMasks(layer: Layer, ancestors: Buffer[], size: Size): Promise<Buffer[]> {
  if (!layer.mask?.imageData || layer.mask.disabled) return ancestors;
  return [...ancestors, await maskToCanvas(layer.mask, size, layer)];
}

function scaleQuad(corners: number[], source: Size, output: Size): [Point, Point, Point, Point] {
  const sx = output.width / source.width;
  const sy = output.height / source.height;
  const point = (index: number): Point => ({
    x: Math.round((corners[index] ?? 0) * sx * 100) / 100,
    y: Math.round((corners[index + 1] ?? 0) * sy * 100) / 100,
  });
  return [point(0), point(2), point(4), point(6)];
}

async function slotMask(slot: Layer, clip: Buffer | null, ancestors: Buffer[], size: Size): Promise<Buffer> {
  let mask: Buffer;
  if (slot.imageData) {
    const plate = await rasterize(slot, ancestors, size);
    mask = plate ? await alphaMask(plate) : await emptyCanvas(size);
  } else if (clip) {
    mask = clip;
  } else {
    mask = await sharp({
      create: { width: size.width, height: size.height, channels: 4, background: { r: 255, g: 255, b: 255, alpha: 1 } },
    })
      .png()
      .toBuffer();
  }
  if (clip) mask = await clipPlate(mask, clip);
  if (slot.mask?.imageData && !slot.mask.disabled) {
    mask = await clipPlate(mask, await maskToCanvas(slot.mask, size, slot));
  }
  for (const ancestor of ancestors) mask = await clipPlate(mask, ancestor);
  return mask;
}

async function walkLayers(
  layers: Layer[],
  ancestors: Buffer[],
  size: Size,
  output: Size,
  state: WalkState,
): Promise<void> {
  let clip: Buffer | null = null;
  for (const layer of layers) {
    if (layer.hidden || layerOpacity(layer) <= 0) continue;
    const slotId = !layer.children?.length && layer.placedLayer ? albumCdSlotId(layer.name ?? "") : null;
    if (slotId && layer.placedLayer) {
      const corners = placementCorners(layer.placedLayer);
      if (corners.length !== 8) continue;
      const width = Math.round(layer.placedLayer.width ?? (layer.right ?? 0) - (layer.left ?? 0));
      const height = Math.round(layer.placedLayer.height ?? (layer.bottom ?? 0) - (layer.top ?? 0));
      if (width < 1 || height < 1) continue;
      const mask = await slotMask(layer, layer.clipping ? clip : null, ancestors, size);
      const resizedMask = await sharp(mask).resize(output.width, output.height, { fit: "fill" }).png().toBuffer();
      state.slots.set(slotId, {
        layer,
        mask: resizedMask,
        width,
        height,
        quad: scaleQuad(corners, size, output),
      });
      state.stack.push({ type: "slot", slotId });
      continue;
    }

    if (layer.children?.length) {
      await walkLayers(layer.children, await ancestorMasks(layer, ancestors, size), size, output, state);
      continue;
    }

    const plate = await rasterize(layer, ancestors, size);
    if (!plate) continue;
    const painted = layer.clipping && clip ? await clipPlate(plate, clip) : plate;
    if (!layer.clipping) clip = await alphaMask(plate);
    const resized = await sharp(painted).resize(output.width, output.height, { fit: "fill" }).png().toBuffer();
    state.plates.push({ png: resized, blend: overlayBlend(layer.blendMode) });
    state.stack.push({ type: "plate", index: state.plates.length - 1 });
  }
}

function findPsd(folderPath: string): string | null {
  const files = readdirSync(folderPath).filter((file) => file.toLowerCase().endsWith(".psd"));
  return files[0] ? join(folderPath, files[0]) : null;
}

export async function prepareAlbumCdTemplate(folder: string, cwd = process.cwd()): Promise<AlbumCdPreparedTemplate> {
  const sourceRoot = albumCdSourceRoot(cwd);
  const folderPath = join(sourceRoot, folder);
  const psdPath = findPsd(folderPath);
  if (!psdPath) throw new Error(`${folder}: PSD پیدا نشد`);

  const psd = readPsd(readFileSync(psdPath), {
    skipCompositeImageData: true,
    skipThumbnail: true,
    skipLinkedFilesData: true,
    useImageData: true,
    totalMemoryLimit: 8 * 1024 * 1024 * 1024,
  } as Parameters<typeof readPsd>[1]);

  const source = { width: psd.width, height: psd.height };
  const output = outputSize(psd.width, psd.height);
  const state: WalkState = { plates: [], slots: new Map(), stack: [] };
  await walkLayers(psd.children ?? [], [], source, output, state);
  if (state.slots.size === 0) throw new Error(`${folder}: جای چاپ جلد، دیسک یا عطف پیدا نشد`);

  const id = albumCdTemplateId(folder);
  const dir = join(albumCdPreparedRoot(cwd), id);
  mkdirSync(dir, { recursive: true });

  const stack: AlbumCdPreparedItem[] = [];
  for (const item of state.stack) {
    if (item.type === "plate") {
      const plate = state.plates[item.index];
      if (!plate) continue;
      const path = `plate-${item.index}.png`;
      writeFileSync(join(dir, path), plate.png);
      stack.push({ type: "plate", plate: { path, blend: plate.blend } });
    } else {
      stack.push(item);
    }
  }

  const slots: AlbumCdPreparedSlot[] = [];
  for (const [slotId, slot] of state.slots) {
    const maskPath = `mask-${slotId}.png`;
    writeFileSync(join(dir, maskPath), slot.mask);
    slots.push({
      id: slotId,
      name: slot.layer.name ?? slotId,
      width: slot.width,
      height: slot.height,
      quad: slot.quad,
      maskPath,
    });
  }

  const prepared: AlbumCdPreparedTemplate = {
    id,
    name: folder.replace(/_/g, " "),
    sourceFolder: folder,
    psdFile: psdPath.slice(folderPath.length + 1),
    width: output.width,
    height: output.height,
    version: "1",
    slots,
    stack,
  };
  writeFileSync(join(dir, "template.json"), `${JSON.stringify(prepared, null, 2)}\n`, "utf8");
  return prepared;
}

export function listAlbumCdTemplateFolders(cwd = process.cwd()): string[] {
  const root = albumCdSourceRoot(cwd);
  if (!existsSync(root)) return [];
  return readdirSync(root).filter((name) => {
    if (name === "prepared" || name === "README.md") return false;
    return existsSync(join(root, name)) && Boolean(findPsd(join(root, name)));
  });
}

export async function prepareAllAlbumCdTemplates(cwd = process.cwd()): Promise<AlbumCdPreparedTemplate[]> {
  const prepared: AlbumCdPreparedTemplate[] = [];
  for (const folder of listAlbumCdTemplateFolders(cwd)) {
    prepared.push(await prepareAlbumCdTemplate(folder, cwd));
  }
  return prepared;
}

export function readPreparedAlbumCdTemplates(cwd = process.cwd()): AlbumCdPreparedTemplate[] {
  const root = albumCdPreparedRoot(cwd);
  if (!existsSync(root)) return [];
  const templates: AlbumCdPreparedTemplate[] = [];
  for (const id of readdirSync(root)) {
    const file = join(root, id, "template.json");
    if (!existsSync(file)) continue;
    templates.push(JSON.parse(readFileSync(file, "utf8")) as AlbumCdPreparedTemplate);
  }
  return templates.sort((a, b) => a.id.localeCompare(b.id));
}

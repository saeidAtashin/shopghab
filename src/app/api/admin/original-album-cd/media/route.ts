import { randomBytes } from "node:crypto";
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname } from "node:path";

import { NextResponse } from "next/server";
import sharp from "sharp";

import { CatalogError } from "@/lib/catalog/logic";
import { catalogErrorResponse, isAdminSession, requireAdmin } from "@/lib/catalog/http";
import { resolveInside, publicRoot } from "@/lib/mockups/paths";

export const dynamic = "force-dynamic";

const MAX_IMAGE_BYTES = 12 * 1024 * 1024;

export async function POST(request: Request) {
  const session = requireAdmin(request);
  if (!isAdminSession(session)) return session;

  try {
    const form = await request.formData();
    const file = form.get("file");
    if (!(file instanceof File)) throw new CatalogError("فایل تصویر پیدا نشد", 400);
    if (file.size < 1 || file.size > MAX_IMAGE_BYTES) {
      throw new CatalogError("حجم عکس باید کمتر از ۱۲ مگابایت باشد", 400);
    }

    const bytes = Buffer.from(await file.arrayBuffer());
    let image: Buffer;
    let thumb: Buffer;
    try {
      image = await sharp(bytes, { failOn: "error" })
        .rotate()
        .resize({ width: 2000, height: 2000, fit: "inside", withoutEnlargement: true })
        .webp({ quality: 82 })
        .toBuffer();
      thumb = await sharp(image).resize(480, 480, { fit: "inside" }).webp({ quality: 75 }).toBuffer();
    } catch {
      throw new CatalogError("فایل تصویر قابل خواندن نیست", 400);
    }

    const id = randomBytes(8).toString("hex");
    const src = `/original-album-cd/m_${id}.webp`;
    const thumbSrc = `/original-album-cd/m_${id}.thumb.webp`;
    writePublicFile(src, image);
    writePublicFile(thumbSrc, thumb);
    return NextResponse.json({ src, thumbSrc });
  } catch (error) {
    return catalogErrorResponse(error);
  }
}

function writePublicFile(publicPath: string, bytes: Buffer): void {
  const absolute = resolveInside(publicRoot(), publicPath.slice(1));
  mkdirSync(dirname(absolute), { recursive: true });
  writeFileSync(absolute, bytes);
}

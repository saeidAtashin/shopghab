import { randomBytes } from "node:crypto";
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname } from "node:path";

import { NextResponse } from "next/server";
import sharp from "sharp";

import { CatalogError } from "@/lib/catalog/logic";
import { catalogErrorResponse, isAdminSession, requireAdmin } from "@/lib/catalog/http";
import { resolveInside } from "@/lib/mockups/paths";
import { highlightMediaRoot } from "@/lib/highlights/store";

export const dynamic = "force-dynamic";

const MAX_IMAGE_BYTES = 8 * 1024 * 1024;
const MAX_VIDEO_BYTES = 25 * 1024 * 1024;

export async function POST(request: Request) {
  const session = requireAdmin(request);
  if (!isAdminSession(session)) return session;

  try {
    const form = await request.formData();
    const kind = String(form.get("kind") ?? "");
    const file = form.get("file");
    if (kind !== "cover" && kind !== "image" && kind !== "banner" && kind !== "video") {
      throw new CatalogError("نوع رسانه نامعتبر است", 400);
    }
    if (!(file instanceof File)) throw new CatalogError("فایل رسانه پیدا نشد", 400);

    const src =
      kind === "video" ? await writeVideo(file) : await writeImage(file, kind === "cover" ? "cover" : "story");
    return NextResponse.json({ src });
  } catch (error) {
    return catalogErrorResponse(error);
  }
}

async function writeImage(file: File, fit: "cover" | "story"): Promise<string> {
  if (file.size < 1 || file.size > MAX_IMAGE_BYTES) {
    throw new CatalogError("حجم عکس باید کمتر از ۸ مگابایت باشد", 400);
  }
  const bytes = Buffer.from(await file.arrayBuffer());
  let webp: Buffer;
  try {
    const pipeline = sharp(bytes, { failOn: "error" }).rotate();
    webp =
      fit === "cover"
        ? await pipeline.resize(640, 640, { fit: "cover" }).webp({ quality: 82 }).toBuffer()
        : await pipeline
            .resize({ width: 1600, height: 1600, fit: "inside", withoutEnlargement: true })
            .webp({ quality: 82 })
            .toBuffer();
  } catch {
    throw new CatalogError("فایل تصویر قابل خواندن نیست", 400);
  }

  const publicPath = `/highlights/m_${randomBytes(8).toString("hex")}.webp`;
  writePublicFile(publicPath, webp);
  return publicPath;
}

async function writeVideo(file: File): Promise<string> {
  if (file.size < 1 || file.size > MAX_VIDEO_BYTES) {
    throw new CatalogError("حجم ویدیو باید کمتر از ۲۵ مگابایت باشد", 400);
  }
  const bytes = Buffer.from(await file.arrayBuffer());
  const extension = videoExtension(bytes);
  if (!extension) throw new CatalogError("ویدیو باید mp4 یا webm باشد", 400);
  const publicPath = `/highlights/m_${randomBytes(8).toString("hex")}.${extension}`;
  writePublicFile(publicPath, bytes);
  return publicPath;
}

function videoExtension(bytes: Buffer): "mp4" | "webm" | null {
  if (bytes.length >= 4 && bytes[0] === 0x1a && bytes[1] === 0x45 && bytes[2] === 0xdf && bytes[3] === 0xa3) {
    return "webm";
  }
  if (bytes.length >= 12 && bytes.subarray(4, 8).toString("ascii") === "ftyp") return "mp4";
  return null;
}

function writePublicFile(publicPath: string, bytes: Buffer): void {
  const absolute = resolveInside(highlightMediaRoot(), publicPath.slice("/highlights/".length));
  mkdirSync(dirname(absolute), { recursive: true });
  writeFileSync(absolute, bytes);
}

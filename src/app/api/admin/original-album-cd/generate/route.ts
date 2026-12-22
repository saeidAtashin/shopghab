import { NextResponse } from "next/server";
import { z } from "zod";

import { catalogErrorResponse, isAdminSession, requireAdmin } from "@/lib/catalog/http";
import { albumCdGenerateStatus, generateAlbumCdMockups } from "@/lib/original-album-cd/mockup-generate";

export const dynamic = "force-dynamic";
export const maxDuration = 120;

const generateSchema = z.object({
  slugs: z.array(z.string().min(1)).max(20).optional(),
  limit: z.number().int().min(1).max(20).optional(),
  all: z.boolean().optional(),
  publish: z.boolean().optional(),
});

export async function GET(request: Request) {
  const session = requireAdmin(request);
  if (!isAdminSession(session)) return session;
  return NextResponse.json(albumCdGenerateStatus());
}

export async function POST(request: Request) {
  const session = requireAdmin(request);
  if (!isAdminSession(session)) return session;

  try {
    const body = generateSchema.parse(await request.json().catch(() => ({})));
    const report = await generateAlbumCdMockups({
      slugs: body.slugs,
      all: body.all,
      missing: !body.all && !body.slugs?.length,
      limit: body.all ? undefined : (body.limit ?? 5),
      publish: body.publish !== false,
      prepareIfNeeded: true,
    });
    return NextResponse.json({ report, status: albumCdGenerateStatus() });
  } catch (error) {
    return catalogErrorResponse(error);
  }
}

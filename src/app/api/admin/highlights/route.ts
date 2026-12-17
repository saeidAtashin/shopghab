import { NextResponse } from "next/server";

import { catalogErrorResponse, isAdminSession, requireAdmin } from "@/lib/catalog/http";
import { readCatalog } from "@/lib/catalog/store";
import { assertHighlightLinks, highlightLinkCatalog } from "@/lib/highlights/links";
import { highlightsDocumentSchema } from "@/lib/highlights/schema";
import { readHighlights, removeUnreferencedHighlightMedia, writeHighlights } from "@/lib/highlights/store";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const session = requireAdmin(request);
  if (!isAdminSession(session)) return session;
  return NextResponse.json(readHighlights());
}

export async function PUT(request: Request) {
  const session = requireAdmin(request);
  if (!isAdminSession(session)) return session;

  try {
    const input = highlightsDocumentSchema.parse(await request.json());
    assertHighlightLinks(input, highlightLinkCatalog(readCatalog()));
    const saved = writeHighlights(input);
    removeUnreferencedHighlightMedia(saved);
    return NextResponse.json(saved);
  } catch (error) {
    return catalogErrorResponse(error);
  }
}

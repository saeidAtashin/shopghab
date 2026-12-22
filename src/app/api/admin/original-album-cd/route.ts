import { NextResponse } from "next/server";

import { catalogErrorResponse, isAdminSession, requireAdmin } from "@/lib/catalog/http";
import { createAlbumCdProduct, queryAlbumCdProducts } from "@/lib/original-album-cd/logic";
import { albumCdWriteSchema } from "@/lib/original-album-cd/schema";
import { mutateAlbumCdCatalog, readAlbumCdCatalog } from "@/lib/original-album-cd/store";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const session = requireAdmin(request);
  if (!isAdminSession(session)) return session;

  const url = new URL(request.url);
  const status = url.searchParams.get("status");
  const result = queryAlbumCdProducts(readAlbumCdCatalog(), {
    q: url.searchParams.get("q") ?? undefined,
    status:
      status === "draft" || status === "published" || status === "archived" || status === "all"
        ? status
        : "all",
    page: Number(url.searchParams.get("page") ?? "1"),
    pageSize: 20,
  });

  return NextResponse.json(result);
}

export async function POST(request: Request) {
  const session = requireAdmin(request);
  if (!isAdminSession(session)) return session;

  try {
    const input = albumCdWriteSchema.parse(await request.json());
    const product = await mutateAlbumCdCatalog((catalog) => {
      const created = createAlbumCdProduct(catalog, input);
      return { catalog: created.catalog, result: created.product };
    });
    return NextResponse.json({ product }, { status: 201 });
  } catch (error) {
    return catalogErrorResponse(error);
  }
}

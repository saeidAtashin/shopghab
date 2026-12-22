import { NextResponse } from "next/server";

import { catalogErrorResponse, isAdminSession, requireAdmin } from "@/lib/catalog/http";
import { updateAlbumCdProduct, updateAlbumCdStatus } from "@/lib/original-album-cd/logic";
import { albumCdStatusPatchSchema, albumCdWriteSchema } from "@/lib/original-album-cd/schema";
import { mutateAlbumCdCatalog, readAlbumCdCatalog } from "@/lib/original-album-cd/store";

export const dynamic = "force-dynamic";

type RouteContext = { params: Promise<{ id: string }> };

export async function GET(request: Request, context: RouteContext) {
  const session = requireAdmin(request);
  if (!isAdminSession(session)) return session;

  const { id } = await context.params;
  const product = readAlbumCdCatalog().products.find((item) => item.id === id);
  if (!product) {
    return NextResponse.json({ error: "محصول پیدا نشد" }, { status: 404 });
  }
  return NextResponse.json({ product });
}

export async function PATCH(request: Request, context: RouteContext) {
  const session = requireAdmin(request);
  if (!isAdminSession(session)) return session;

  const { id } = await context.params;
  try {
    const body: unknown = await request.json();
    const statusPatch = albumCdStatusPatchSchema.safeParse(body);
    const product = await mutateAlbumCdCatalog((catalog) => {
      const updated = statusPatch.success
        ? updateAlbumCdStatus(catalog, id, statusPatch.data.status)
        : updateAlbumCdProduct(catalog, id, albumCdWriteSchema.parse(body));
      return { catalog: updated.catalog, result: updated.product };
    });
    return NextResponse.json({ product });
  } catch (error) {
    return catalogErrorResponse(error);
  }
}

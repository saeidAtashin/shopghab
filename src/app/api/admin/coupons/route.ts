import { NextResponse } from "next/server";

import { catalogErrorResponse, isAdminSession, requireAdmin } from "@/lib/catalog/http";
import { couponsDocumentSchema } from "@/lib/coupons/schema";
import { readCoupons, writeCouponDefinitions } from "@/lib/coupons/store";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const session = requireAdmin(request);
  if (!isAdminSession(session)) return session;
  return NextResponse.json(readCoupons());
}

export async function PUT(request: Request) {
  const session = requireAdmin(request);
  if (!isAdminSession(session)) return session;

  try {
    const input = couponsDocumentSchema.parse(await request.json());
    return NextResponse.json(await writeCouponDefinitions(input));
  } catch (error) {
    return catalogErrorResponse(error);
  }
}

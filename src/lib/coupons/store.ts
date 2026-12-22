import "server-only";

import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";

import { normalizeIranPhone } from "@/lib/phone";
import { readShopActivity } from "@/lib/shop/activity-store";
import type { CartLineItem } from "@/lib/shop/types";

import {
  couponApplyError,
  quoteCouponFromDocument,
  type CouponQuote,
} from "./apply";
import {
  couponsDocumentSchema,
  EMPTY_COUPONS,
  normalizeCouponCode,
  parseCoupons,
  type Coupon,
  type CouponsDocument,
} from "./schema";

let writeQueue: Promise<unknown> = Promise.resolve();

function enqueue<T>(task: () => T): Promise<T> {
  const run = writeQueue.then(task, task);
  writeQueue = run.then(
    () => undefined,
    () => undefined,
  );
  return run;
}

export function couponsPath(): string {
  return join(process.cwd(), "data", "coupons.json");
}

export function readCoupons(): CouponsDocument {
  const file = couponsPath();
  if (!existsSync(file)) return structuredClone(EMPTY_COUPONS);
  try {
    return parseCoupons(JSON.parse(readFileSync(file, "utf8")));
  } catch {
    return structuredClone(EMPTY_COUPONS);
  }
}

function writeCouponsFile(doc: CouponsDocument): CouponsDocument {
  const validated = couponsDocumentSchema.parse(doc);
  const file = couponsPath();
  mkdirSync(dirname(file), { recursive: true });
  const tmp = `${file}.${process.pid}.tmp`;
  writeFileSync(tmp, `${JSON.stringify(validated, null, 2)}\n`, "utf8");
  renameSync(tmp, file);
  return validated;
}

export function priorOrderCountForPhone(phone: string): number {
  const normalized = normalizeIranPhone(phone);
  if (!normalized) return 0;
  return readShopActivity().orders.filter((order) => order.phone === normalized).length;
}

function mergeUsage(existing: CouponsDocument, incoming: CouponsDocument): CouponsDocument {
  const previous = new Map(existing.coupons.map((coupon) => [coupon.id, coupon]));
  return {
    coupons: incoming.coupons.map((coupon) => {
      const current = previous.get(coupon.id);
      return {
        ...coupon,
        usedCount: current?.usedCount ?? 0,
        usedBy: current?.usedBy ?? {},
      };
    }),
  };
}

function normalizeDefinitions(input: CouponsDocument): CouponsDocument {
  return {
    coupons: input.coupons.map((coupon) => ({
      ...coupon,
      code: normalizeCouponCode(coupon.code),
      title: coupon.title?.trim() ?? "",
      startsAt: coupon.startsAt?.trim() || undefined,
      endsAt: coupon.endsAt?.trim() || undefined,
    })),
  };
}

export function writeCouponDefinitions(input: CouponsDocument): Promise<CouponsDocument> {
  return enqueue(() =>
    writeCouponsFile(mergeUsage(readCoupons(), couponsDocumentSchema.parse(normalizeDefinitions(input)))),
  );
}

function couponContext(phone: string) {
  return {
    phone,
    priorOrderCount: priorOrderCountForPhone(phone),
  };
}

export function quoteStoredCoupon(
  code: string,
  items: CartLineItem[],
  phone: string,
): CouponQuote | { error: string } {
  return quoteCouponFromDocument(readCoupons(), code, items, couponContext(phone));
}

function bumpUsage(coupon: Coupon, phone: string): Coupon {
  return {
    ...coupon,
    usedCount: coupon.usedCount + 1,
    usedBy: {
      ...coupon.usedBy,
      [phone]: (coupon.usedBy[phone] ?? 0) + 1,
    },
  };
}

function dropUsage(coupon: Coupon, phone: string): Coupon {
  const nextCount = Math.max(0, (coupon.usedBy[phone] ?? 0) - 1);
  const usedBy = { ...coupon.usedBy };
  if (nextCount === 0) delete usedBy[phone];
  else usedBy[phone] = nextCount;
  return {
    ...coupon,
    usedCount: Math.max(0, coupon.usedCount - 1),
    usedBy,
  };
}

export function redeemStoredCoupon(
  code: string,
  items: CartLineItem[],
  phone: string,
): Promise<CouponQuote | { error: string }> {
  return enqueue(() => {
    const doc = readCoupons();
    const quote = quoteCouponFromDocument(doc, code, items, couponContext(phone));
    if (couponApplyError(quote)) return quote;
    writeCouponsFile({
      coupons: doc.coupons.map((coupon) => (coupon.code === quote.code ? bumpUsage(coupon, phone) : coupon)),
    });
    return quote;
  });
}

export function rollbackStoredCoupon(code: string, phone: string): Promise<void> {
  return enqueue(() => {
    const doc = readCoupons();
    const wanted = code.trim().toUpperCase();
    writeCouponsFile({
      coupons: doc.coupons.map((coupon) => (coupon.code === wanted ? dropUsage(coupon, phone) : coupon)),
    });
  });
}

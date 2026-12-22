import assert from "node:assert/strict";
import test from "node:test";

import type { CartLineItem } from "@/lib/shop/types";

import { couponApplyError, quoteCoupon, quoteCouponFromDocument } from "./apply";
import { couponsDocumentSchema, emptyCoupon, type Coupon } from "./schema";

function customItem(unitPrice: number, qty = 1, designId = "dsn_test"): CartLineItem {
  return {
    kind: "custom",
    designId,
    previewUrl: "",
    qty,
    unitPrice,
    title: "قاب سفارشی",
    brandSlug: "apple",
    modelSlug: "iphone-15",
    caseTypeSlug: "matte",
  };
}

function coupon(patch: Partial<Coupon> = {}): Coupon {
  return {
    ...emptyCoupon(),
    id: "cpn_aabbccddeeff",
    code: "FIRST10",
    ...patch,
  };
}

const newCustomer = { phone: "09120000000", priorOrderCount: 0 };
const returningCustomer = { phone: "09120000000", priorOrderCount: 1 };

test("FIRST10 gives 10 percent to a new customer", () => {
  const result = quoteCoupon(coupon({ firstOrderOnly: true, perPhoneLimit: 1, value: 10 }), [customItem(1_000_000)], newCustomer);
  assert.equal(couponApplyError(result), false);
  if (couponApplyError(result)) return;
  assert.equal(result.discountAmount, 100_000);
  assert.equal(result.payable, 900_000);
});

test("FIRST10 is rejected for a returning customer", () => {
  const result = quoteCoupon(coupon({ firstOrderOnly: true, value: 10 }), [customItem(1_000_000)], returningCustomer);
  assert.equal(couponApplyError(result), true);
  if (!couponApplyError(result)) return;
  assert.match(result.error, /اولین سفارش/);
});

test("second item percent discounts the cheaper case", () => {
  const result = quoteCoupon(
    coupon({ code: "PAIR50", kind: "second_item_percent", value: 50, minQty: 2 }),
    [customItem(1_300_000, 1, "a"), customItem(1_200_000, 1, "b")],
    newCustomer,
  );
  assert.equal(couponApplyError(result), false);
  if (couponApplyError(result)) return;
  assert.equal(result.discountAmount, 600_000);
  assert.equal(result.payable, 1_900_000);
});

test("pair price charges the special amount for two cases", () => {
  const result = quoteCoupon(
    coupon({ code: "TWOPACK", kind: "pair_price", value: 2_000_000, minQty: 2 }),
    [customItem(1_300_000, 2)],
    newCustomer,
  );
  assert.equal(couponApplyError(result), false);
  if (couponApplyError(result)) return;
  assert.equal(result.subtotal, 2_600_000);
  assert.equal(result.discountAmount, 600_000);
  assert.equal(result.payable, 2_000_000);
});

test("min qty rejects a single-case cart", () => {
  const result = quoteCoupon(
    coupon({ code: "PAIR50", kind: "second_item_percent", value: 50, minQty: 2 }),
    [customItem(1_300_000)],
    newCustomer,
  );
  assert.equal(couponApplyError(result), true);
});

test("expired coupon is rejected", () => {
  const result = quoteCoupon(
    coupon({ endsAt: "2020-01-01T00:00:00.000Z" }),
    [customItem(1_000_000)],
    { ...newCustomer, now: new Date("2026-01-01T00:00:00.000Z") },
  );
  assert.equal(couponApplyError(result), true);
  if (!couponApplyError(result)) return;
  assert.match(result.error, /مهلت/);
});

test("usage limit is enforced", () => {
  const result = quoteCoupon(
    coupon({ usageLimit: 2, usedCount: 2 }),
    [customItem(1_000_000)],
    newCustomer,
  );
  assert.equal(couponApplyError(result), true);
  if (!couponApplyError(result)) return;
  assert.match(result.error, /سقف/);
});

test("fixed discount cannot exceed the cart subtotal", () => {
  const result = quoteCoupon(
    coupon({ kind: "fixed", value: 2_000_000 }),
    [customItem(1_000_000)],
    newCustomer,
  );
  assert.equal(couponApplyError(result), false);
  if (couponApplyError(result)) return;
  assert.equal(result.discountAmount, 1_000_000);
  assert.equal(result.payable, 0);
});

test("unknown code is rejected", () => {
  const result = quoteCouponFromDocument({ coupons: [coupon()] }, "SAVE20", [customItem(1_000_000)], newCustomer);
  assert.equal(couponApplyError(result), true);
});

test("duplicate coupon codes fail schema validation", () => {
  const parsed = couponsDocumentSchema.safeParse({
    coupons: [coupon({ id: "cpn_aaaaaaaaaaaa" }), coupon({ id: "cpn_bbbbbbbbbbbb" })],
  });
  assert.equal(parsed.success, false);
});

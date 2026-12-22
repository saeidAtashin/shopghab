import { z } from "zod";

export const couponKindSchema = z.enum(["percent", "fixed", "second_item_percent", "pair_price"]);

export const couponCodeSchema = z
  .string()
  .trim()
  .min(2, "کد تخفیف حداقل ۲ نویسه است")
  .max(32, "کد تخفیف حداکثر ۳۲ نویسه است")
  .regex(/^[A-Z0-9]+$/, "کد تخفیف فقط حروف انگلیسی و عدد است");

const optionalPositiveInt = z.number().int().positive().optional();
const optionalIsoDate = z
  .string()
  .trim()
  .refine((value) => value.length === 0 || Number.isFinite(Date.parse(value)), "تاریخ نامعتبر است")
  .optional();

export const couponSchema = z
  .object({
    id: z.string().regex(/^cpn_[a-f0-9]{12}$/),
    code: z.preprocess(
      (value) => (typeof value === "string" ? normalizeCouponCode(value) : value),
      couponCodeSchema,
    ),
    title: z.string().trim().max(80).optional().default(""),
    enabled: z.boolean(),
    kind: couponKindSchema,
    value: z.number().int().positive("مقدار تخفیف باید بزرگ‌تر از صفر باشد"),
    firstOrderOnly: z.boolean(),
    minQty: z.number().int().min(1).max(50),
    minSubtotal: z.number().int().min(0).optional(),
    maxDiscount: optionalPositiveInt,
    usageLimit: optionalPositiveInt,
    perPhoneLimit: optionalPositiveInt,
    startsAt: optionalIsoDate,
    endsAt: optionalIsoDate,
    usedCount: z.number().int().min(0).default(0),
    usedBy: z.record(z.string(), z.number().int().min(0)).default({}),
  })
  .strict()
  .superRefine((coupon, ctx) => {
    if ((coupon.kind === "percent" || coupon.kind === "second_item_percent") && coupon.value > 100) {
      ctx.addIssue({ code: "custom", message: "درصد تخفیف حداکثر ۱۰۰ است", path: ["value"] });
    }
    if (coupon.startsAt && coupon.endsAt && Date.parse(coupon.startsAt) > Date.parse(coupon.endsAt)) {
      ctx.addIssue({ code: "custom", message: "تاریخ پایان باید بعد از تاریخ شروع باشد", path: ["endsAt"] });
    }
  });

export const couponsDocumentSchema = z
  .object({
    coupons: z.array(couponSchema).max(100, "حداکثر ۱۰۰ کد تخفیف مجاز است"),
  })
  .strict()
  .superRefine((doc, ctx) => {
    const seen = new Set<string>();
    for (const [index, coupon] of doc.coupons.entries()) {
      if (seen.has(coupon.code)) {
        ctx.addIssue({
          code: "custom",
          message: `کد ${coupon.code} تکراری است`,
          path: ["coupons", index, "code"],
        });
      }
      seen.add(coupon.code);
    }
  });

export type CouponKind = z.infer<typeof couponKindSchema>;
export type Coupon = z.infer<typeof couponSchema>;
export type CouponsDocument = z.infer<typeof couponsDocumentSchema>;

export const EMPTY_COUPONS: CouponsDocument = { coupons: [] };

export const COUPON_KIND_LABELS: { id: CouponKind; label: string }[] = [
  { id: "percent", label: "درصد از کل سبد" },
  { id: "fixed", label: "مبلغ ثابت از کل سبد" },
  { id: "second_item_percent", label: "درصد روی قاب دوم / ارزان‌تر" },
  { id: "pair_price", label: "قیمت ویژه برای دو قاب" },
];

export function normalizeCouponCode(value: string): string {
  return value.trim().toUpperCase().replace(/[^A-Z0-9]/g, "");
}

export function parseCoupons(value: unknown): CouponsDocument {
  const parsed = couponsDocumentSchema.safeParse(value);
  if (!parsed.success) return structuredClone(EMPTY_COUPONS);
  return parsed.data;
}

export function createCouponId(): string {
  return `cpn_${randomHex(12)}`;
}

export function emptyCoupon(): Coupon {
  return {
    id: createCouponId(),
    code: "",
    title: "",
    enabled: true,
    kind: "percent",
    value: 10,
    firstOrderOnly: false,
    minQty: 1,
    usedCount: 0,
    usedBy: {},
  };
}

function randomHex(length: number): string {
  const bytes = new Uint8Array(length / 2);
  crypto.getRandomValues(bytes);
  return [...bytes].map((byte) => byte.toString(16).padStart(2, "0")).join("");
}

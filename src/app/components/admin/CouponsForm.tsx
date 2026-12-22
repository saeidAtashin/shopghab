"use client";

import { useState, type FormEvent } from "react";

import { adminJson } from "@/app/components/admin/AdminShell";
import {
  COUPON_KIND_LABELS,
  emptyCoupon,
  normalizeCouponCode,
  type Coupon,
  type CouponKind,
  type CouponsDocument,
} from "@/lib/coupons/schema";

const FIELD =
  "w-full rounded-xl border border-border bg-background px-3 py-2 text-sm text-foreground outline-none focus:border-cyan-500";

function optionalNumber(value: string): number | undefined {
  const trimmed = value.trim();
  if (!trimmed) return undefined;
  const parsed = Number(trimmed);
  return Number.isFinite(parsed) ? parsed : undefined;
}

function toLocalInput(value: string | undefined): string {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  const pad = (part: number) => String(part).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

function fromLocalInput(value: string): string | undefined {
  if (!value.trim()) return undefined;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? undefined : date.toISOString();
}

function kindHint(kind: CouponKind): string {
  if (kind === "percent") return "مثلاً ۱۰ برای FIRST10";
  if (kind === "fixed") return "مبلغ تخفیف به تومان";
  if (kind === "second_item_percent") return "درصد تخفیف روی ارزان‌ترین قاب وقتی حداقل دو قاب در سبد است";
  return "قیمت دو قاب گران‌تر به تومان";
}

function prepareDocument(draft: CouponsDocument): CouponsDocument {
  return {
    coupons: draft.coupons.map((coupon) => ({
      ...coupon,
      code: normalizeCouponCode(coupon.code),
      title: coupon.title?.trim() ?? "",
      minSubtotal: coupon.minSubtotal && coupon.minSubtotal > 0 ? coupon.minSubtotal : undefined,
      maxDiscount: coupon.maxDiscount && coupon.maxDiscount > 0 ? coupon.maxDiscount : undefined,
      usageLimit: coupon.usageLimit && coupon.usageLimit > 0 ? coupon.usageLimit : undefined,
      perPhoneLimit: coupon.perPhoneLimit && coupon.perPhoneLimit > 0 ? coupon.perPhoneLimit : undefined,
      startsAt: coupon.startsAt || undefined,
      endsAt: coupon.endsAt || undefined,
    })),
  };
}

export default function CouponsForm({ initial }: { initial: CouponsDocument }) {
  const [draft, setDraft] = useState(initial);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [saving, setSaving] = useState(false);

  function updateCoupon(id: string, patch: Partial<Coupon>) {
    setDraft((current) => ({
      coupons: current.coupons.map((coupon) => (coupon.id === id ? { ...coupon, ...patch } : coupon)),
    }));
  }

  function addCoupon(preset?: Partial<Coupon>) {
    setDraft((current) => ({
      coupons: [...current.coupons, { ...emptyCoupon(), ...preset }],
    }));
  }

  async function save(event: FormEvent) {
    event.preventDefault();
    setError("");
    setNotice("");
    setSaving(true);
    try {
      const saved = await adminJson<CouponsDocument>("/api/admin/coupons", {
        method: "PUT",
        body: JSON.stringify(prepareDocument(draft)),
      });
      setDraft(saved);
      setNotice("کدهای تخفیف ذخیره شد.");
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "ذخیره انجام نشد");
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={(event) => void save(event)} className="space-y-6">
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => addCoupon()}
          className="rounded-xl bg-cyan-500 px-4 py-2 text-sm font-bold text-black"
        >
          کد جدید
        </button>
        <button
          type="button"
          onClick={() =>
            addCoupon({
              code: "FIRST10",
              title: "اولین سفارش",
              kind: "percent",
              value: 10,
              firstOrderOnly: true,
              perPhoneLimit: 1,
            })
          }
          className="rounded-xl border border-border px-4 py-2 text-sm font-bold text-foreground"
        >
          نمونه FIRST10
        </button>
        <button
          type="button"
          onClick={() =>
            addCoupon({
              code: "PAIR50",
              title: "تخفیف قاب دوم",
              kind: "second_item_percent",
              value: 50,
              minQty: 2,
            })
          }
          className="rounded-xl border border-border px-4 py-2 text-sm font-bold text-foreground"
        >
          نمونه خرید دو قاب
        </button>
      </div>

      {draft.coupons.length === 0 ? (
        <p className="rounded-3xl border border-border bg-surface p-8 text-center text-muted">
          هنوز کد تخفیفی ثبت نشده است.
        </p>
      ) : (
        <div className="grid gap-4">
          {draft.coupons.map((coupon) => (
            <article key={coupon.id} className="rounded-3xl border border-border bg-surface p-5">
              <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                <p className="font-black text-cyan-400" dir="ltr">
                  {coupon.code || "کد جدید"}
                </p>
                <div className="flex items-center gap-3">
                  <label className="flex items-center gap-2 text-sm">
                    <input
                      type="checkbox"
                      checked={coupon.enabled}
                      onChange={(event) => updateCoupon(coupon.id, { enabled: event.target.checked })}
                    />
                    فعال
                  </label>
                  <button
                    type="button"
                    onClick={() =>
                      setDraft((current) => ({
                        coupons: current.coupons.filter((item) => item.id !== coupon.id),
                      }))
                    }
                    className="text-sm text-red-300"
                  >
                    حذف
                  </button>
                </div>
              </div>

              <div className="grid gap-3 md:grid-cols-2">
                <label className="text-sm">
                  کد
                  <input
                    className={`${FIELD} mt-1`}
                    dir="ltr"
                    value={coupon.code}
                    onChange={(event) => updateCoupon(coupon.id, { code: normalizeCouponCode(event.target.value) })}
                  />
                </label>
                <label className="text-sm">
                  عنوان
                  <input
                    className={`${FIELD} mt-1`}
                    value={coupon.title ?? ""}
                    onChange={(event) => updateCoupon(coupon.id, { title: event.target.value })}
                  />
                </label>
                <label className="text-sm">
                  نوع تخفیف
                  <select
                    className={`${FIELD} mt-1`}
                    value={coupon.kind}
                    onChange={(event) => {
                      const kind = event.target.value as CouponKind;
                      updateCoupon(coupon.id, {
                        kind,
                        minQty: kind === "second_item_percent" || kind === "pair_price" ? Math.max(coupon.minQty, 2) : coupon.minQty,
                      });
                    }}
                  >
                    {COUPON_KIND_LABELS.map((kind) => (
                      <option key={kind.id} value={kind.id}>
                        {kind.label}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="text-sm">
                  مقدار
                  <input
                    className={`${FIELD} mt-1`}
                    type="number"
                    min={1}
                    value={coupon.value}
                    onChange={(event) => updateCoupon(coupon.id, { value: Number(event.target.value) || 0 })}
                  />
                  <span className="mt-1 block text-xs text-muted">{kindHint(coupon.kind)}</span>
                </label>
                <label className="text-sm">
                  حداقل تعداد قاب
                  <input
                    className={`${FIELD} mt-1`}
                    type="number"
                    min={1}
                    value={coupon.minQty}
                    onChange={(event) => updateCoupon(coupon.id, { minQty: Number(event.target.value) || 1 })}
                  />
                </label>
                <label className="text-sm">
                  حداقل مبلغ سبد
                  <input
                    className={`${FIELD} mt-1`}
                    type="number"
                    min={0}
                    value={coupon.minSubtotal ?? ""}
                    onChange={(event) => updateCoupon(coupon.id, { minSubtotal: optionalNumber(event.target.value) })}
                  />
                </label>
                <label className="text-sm">
                  سقف مبلغ تخفیف
                  <input
                    className={`${FIELD} mt-1`}
                    type="number"
                    min={1}
                    value={coupon.maxDiscount ?? ""}
                    onChange={(event) => updateCoupon(coupon.id, { maxDiscount: optionalNumber(event.target.value) })}
                  />
                </label>
                <label className="text-sm">
                  سقف کل استفاده
                  <input
                    className={`${FIELD} mt-1`}
                    type="number"
                    min={1}
                    value={coupon.usageLimit ?? ""}
                    onChange={(event) => updateCoupon(coupon.id, { usageLimit: optionalNumber(event.target.value) })}
                  />
                </label>
                <label className="text-sm">
                  سقف استفاده هر موبایل
                  <input
                    className={`${FIELD} mt-1`}
                    type="number"
                    min={1}
                    value={coupon.perPhoneLimit ?? ""}
                    onChange={(event) => updateCoupon(coupon.id, { perPhoneLimit: optionalNumber(event.target.value) })}
                  />
                </label>
                <label className="text-sm">
                  شروع
                  <input
                    className={`${FIELD} mt-1`}
                    type="datetime-local"
                    value={toLocalInput(coupon.startsAt)}
                    onChange={(event) => updateCoupon(coupon.id, { startsAt: fromLocalInput(event.target.value) })}
                  />
                </label>
                <label className="text-sm">
                  پایان
                  <input
                    className={`${FIELD} mt-1`}
                    type="datetime-local"
                    value={toLocalInput(coupon.endsAt)}
                    onChange={(event) => updateCoupon(coupon.id, { endsAt: fromLocalInput(event.target.value) })}
                  />
                </label>
              </div>

              <label className="mt-4 flex items-center gap-2 text-sm">
                <input
                  type="checkbox"
                  checked={coupon.firstOrderOnly}
                  onChange={(event) => updateCoupon(coupon.id, { firstOrderOnly: event.target.checked })}
                />
                فقط اولین سفارش مشتری
              </label>
              <p className="mt-3 text-xs text-muted">
                استفاده شده: {coupon.usedCount}
                {coupon.usageLimit ? ` از ${coupon.usageLimit}` : ""}
              </p>
            </article>
          ))}
        </div>
      )}

      {error ? <p className="text-sm text-red-300">{error}</p> : null}
      {notice ? <p className="text-sm text-cyan-300">{notice}</p> : null}

      <button
        type="submit"
        disabled={saving}
        className="rounded-xl bg-cyan-500 px-5 py-3 text-sm font-bold text-black disabled:opacity-50"
      >
        {saving ? "در حال ذخیره..." : "ذخیره کدها"}
      </button>
    </form>
  );
}

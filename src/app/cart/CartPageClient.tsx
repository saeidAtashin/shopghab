"use client";

import { useMemo } from "react";
import Link from "next/link";

import {
  ArrowLeft,
  Check,
  ChevronLeft,
  Minus,
  Package,
  Palette,
  Plus,
  ShoppingBag,
  Smartphone,
  Trash2,
} from "lucide-react";

import { useShopCart } from "@/app/context/ShopCartContext";

import DockableAction from "@/app/components/ui/DockableAction";
import ZoomableImage from "@/app/components/ui/ZoomableImage";

import { getReadyCaseById } from "@/lib/cases/ready.static";

import { getBrandBySlug, getCaseTypeBySlug, getModelBySlug } from "@/lib/cases";

import { formatToman } from "@/lib/shop/format";
import { linePreview } from "@/lib/shop/line-preview";
import { getCartItemKey } from "@/lib/shop/types";

// --------------------------------------------------
// Types
// --------------------------------------------------

type CartLine = ReturnType<typeof useShopCart>["items"][number];

type CartPrice = Parameters<typeof formatToman>[0];

type DisplayCartItem = {
  item: CartLine;
  key: string;
  title: string;
  price: CartPrice;
  preview: ReturnType<typeof linePreview>;
  description?: string;
  specifications: string[];
};

// --------------------------------------------------
// Helpers
// --------------------------------------------------

function formatQuantity(quantity: number): string {
  return new Intl.NumberFormat("fa-IR").format(quantity);
}

function getItemSpecifications(item: Exclude<CartLine, { kind: "ready" }>) {
  const brand = getBrandBySlug(item.brandSlug)?.name;

  const model = getModelBySlug(item.brandSlug, item.modelSlug)?.name;

  const caseType = getCaseTypeBySlug(item.caseTypeSlug)?.name;

  return [brand, model, caseType].filter((value): value is string =>
    Boolean(value),
  );
}

// --------------------------------------------------
// Product Card
// --------------------------------------------------

function CartItemCard({
  entry,
  onIncrement,
  onDecrement,
  onRemove,
}: {
  entry: DisplayCartItem;
  onIncrement: (key: string) => void;
  onDecrement: (key: string) => void;
  onRemove: (key: string) => void;
}) {
  const isReady = entry.item.kind === "ready";

  const lineTotal = Number(entry.price) * entry.item.qty;

  return (
    <li className="group rounded-2xl border border-border bg-card/50 p-4 transition-all duration-200 hover:border-cyan-500/25 hover:bg-card/70 sm:p-5">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start">
        {/* Product Image */}

        <div className="relative h-28 w-full shrink-0 overflow-hidden rounded-xl border border-border bg-background sm:h-32 sm:w-28">
          {entry.preview ? (
            <ZoomableImage
              src={entry.preview.src}
              alt={entry.preview.alt || entry.title}
              className="h-full w-full"
            />
          ) : (
            <div className="flex h-full flex-col items-center justify-center gap-2 bg-gradient-to-br from-cyan-950/40 to-violet-950/40 text-cyan-400">
              <Package className="h-8 w-8" />
              <span className="text-[10px] text-muted">بدون تصویر</span>
            </div>
          )}

          {isReady && (
            <span className="absolute bottom-2 right-2 rounded-md border border-white/10 bg-black/70 px-2 py-1 text-[9px] font-semibold text-white backdrop-blur">
              طرح آماده
            </span>
          )}
        </div>

        {/* Product Information */}

        <div className="min-w-0 flex-1">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <h2 className="text-sm font-bold leading-7 text-foreground sm:text-base">
                {entry.title}
              </h2>

              {entry.description && (
                <p className="mt-1 line-clamp-2 text-xs leading-6 text-muted">
                  {entry.description}
                </p>
              )}
            </div>

            <button
              type="button"
              onClick={() => onRemove(entry.key)}
              aria-label={`حذف ${entry.title} از سبد خرید`}
              title="حذف محصول"
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-transparent text-muted transition hover:border-red-500/20 hover:bg-red-500/10 hover:text-red-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-400"
            >
              <Trash2 className="h-4 w-4" />
            </button>
          </div>

          {/* Product Specifications */}

          {!isReady && entry.specifications.length > 0 && (
            <div className="mt-3 flex flex-wrap items-center gap-1.5">
              <Smartphone className="h-3.5 w-3.5 shrink-0 text-cyan-400" />

              {entry.specifications.map((specification, index) => (
                <span
                  key={`${entry.key}-spec-${index}`}
                  className="text-[11px] text-muted"
                >
                  {index > 0 && <span className="mx-1 text-border">/</span>}

                  {specification}
                </span>
              ))}
            </div>
          )}

          {!isReady && (
            <div className="mt-2 inline-flex items-center gap-1.5 rounded-lg bg-cyan-500/[0.07] px-2.5 py-1 text-[10px] font-medium text-cyan-400">
              <Palette className="h-3 w-3" />

              {entry.item.kind === "catalog"
                ? "طرح پیش‌ساخته"
                : "طراحی اختصاصی"}
            </div>
          )}

          {/* Price and Quantity */}

          <div className="mt-5 flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="text-[10px] text-muted">قیمت هر عدد</p>

              <p className="mt-1 text-sm font-bold text-foreground">
                {formatToman(entry.price)}
              </p>

              {entry.item.qty > 1 && (
                <p className="mt-1 text-xs text-cyan-400">
                  جمع این محصول: {formatToman(lineTotal)}
                </p>
              )}
            </div>

            {/* Quantity Control */}

            <div className="flex items-center gap-3 rounded-xl border border-border bg-background/70 p-1.5">
              <button
                type="button"
                onClick={() => onIncrement(entry.key)}
                aria-label={`افزایش تعداد ${entry.title}`}
                title="افزایش تعداد"
                className="flex h-8 w-8 items-center justify-center rounded-lg bg-cyan-500/10 text-cyan-400 transition hover:bg-cyan-500/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400"
              >
                <Plus className="h-4 w-4" />
              </button>

              <span
                dir="ltr"
                aria-live="polite"
                className="min-w-5 text-center text-sm font-bold tabular-nums text-foreground"
              >
                {formatQuantity(entry.item.qty)}
              </span>

              <button
                type="button"
                onClick={() => onDecrement(entry.key)}
                aria-label={`کاهش تعداد ${entry.title}`}
                title="کاهش تعداد"
                className="flex h-8 w-8 items-center justify-center rounded-lg bg-white/[0.05] text-muted transition hover:bg-red-500/10 hover:text-red-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400"
              >
                <Minus className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>
      </div>
    </li>
  );
}

// --------------------------------------------------
// Empty Cart
// --------------------------------------------------

function EmptyCart() {
  return (
    <main
      id="main"
      tabIndex={-1}
      className="mx-auto flex min-h-[65vh] max-w-2xl flex-col items-center justify-center px-4 pb-20 pt-28 text-center outline-none"
    >
      <div className="relative flex h-24 w-24 items-center justify-center rounded-3xl border border-cyan-500/15 bg-cyan-500/[0.06] text-cyan-400">
        <ShoppingBag className="h-10 w-10" />

        <span className="absolute -bottom-2 -left-2 flex h-9 w-9 items-center justify-center rounded-xl border border-border bg-card text-muted">
          <Package className="h-4 w-4" />
        </span>
      </div>

      <p className="mt-8 text-xs font-bold text-cyan-400">سبد خرید شما</p>

      <h1 className="mt-3 text-2xl font-black text-foreground sm:text-3xl">
        هنوز چیزی انتخاب نکرده‌ای!
      </h1>

      <p className="mt-3 max-w-sm text-sm leading-8 text-muted">
        می‌توانی یکی از طرح‌های آماده را انتخاب کنی یا از ابتدا قاب اختصاصی خودت
        را بسازی.
      </p>

      <div className="mt-7 flex w-full flex-col justify-center gap-3 sm:w-auto sm:flex-row">
        <Link
          href="/designs"
          className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl border border-border px-6 py-3 text-sm font-bold text-foreground transition hover:border-cyan-500/30 hover:text-cyan-400"
        >
          <Palette className="h-4 w-4" />
          طراحی‌های آماده
        </Link>

        <Link
          href="/create"
          className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-cyan-500 px-6 py-3 text-sm font-bold text-black transition hover:bg-cyan-400"
        >
          طراحی قاب
          <ArrowLeft className="h-4 w-4" />
        </Link>
      </div>
    </main>
  );
}

// --------------------------------------------------
// Order Summary
// --------------------------------------------------

function OrderSummary({
  subtotal,
  totalQuantity,
}: {
  subtotal: number;
  totalQuantity: number;
}) {
  return (
    <section className="overflow-hidden rounded-2xl border border-border bg-card/60">
      <div className="border-b border-border p-5">
        <div className="flex items-center gap-2">
          <ShoppingBag className="h-5 w-5 text-cyan-400" />

          <h2 className="font-bold text-foreground">خلاصه سفارش</h2>
        </div>
      </div>

      <div className="space-y-4 p-5">
        <div className="flex items-center justify-between gap-3 text-sm">
          <span className="text-muted">تعداد محصولات</span>

          <span className="font-semibold text-foreground">
            {formatQuantity(totalQuantity)} عدد
          </span>
        </div>

        <div className="flex items-center justify-between gap-3 text-sm">
          <span className="text-muted">جمع محصولات</span>

          <span className="font-semibold text-foreground">
            {formatToman(subtotal)}
          </span>
        </div>

        <div className="h-px bg-border" />

        <div className="flex items-center justify-between gap-3">
          <span className="font-bold text-foreground">مبلغ سفارش</span>

          <div className="text-left">
            <p className="text-lg font-black text-cyan-400">
              {formatToman(subtotal)}
            </p>
          </div>
        </div>

        <p className="text-[10px] leading-6 text-muted">
          مبلغ نهایی سفارش در مرحله تکمیل خرید نمایش داده می‌شود.
        </p>

        <DockableAction className="mt-4">
          <Link
            href="/checkout"
            className="flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-cyan-500 py-3.5 text-sm font-black text-black shadow-lg shadow-cyan-500/10 transition hover:bg-cyan-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300"
          >
            ادامه و پرداخت
            <ChevronLeft className="h-4 w-4" />
          </Link>
        </DockableAction>

        <Link
          href="/designs"
          className="flex items-center justify-center gap-1.5 py-2 text-xs font-medium text-muted transition hover:text-cyan-400"
        >
          ادامه خرید
          <ArrowLeft className="h-3.5 w-3.5" />
        </Link>
      </div>
    </section>
  );
}

// --------------------------------------------------
// Main Page
// --------------------------------------------------

export default function CartPageClient() {
  const { items, subtotal, incrementQty, decrementQty, removeItem } =
    useShopCart();

  // ----------------------------------------------
  // Display Items
  // ----------------------------------------------

  const displayItems = useMemo<DisplayCartItem[]>(() => {
    const result: DisplayCartItem[] = [];

    for (const item of items) {
      const preview = linePreview(item, {
        allowData: true,
      });

      const key = getCartItemKey(item);

      if (item.kind === "ready") {
        const product = getReadyCaseById(item.productId);

        if (!product) continue;

        result.push({
          item,
          key,
          title: product.title,
          price: product.price,
          preview,
          specifications: [],
        });

        continue;
      }

      result.push({
        item,
        key,
        title: item.title,
        price: item.unitPrice,
        preview,
        description: item.kind === "custom" ? item.description : undefined,
        specifications: getItemSpecifications(item),
      });
    }

    return result;
  }, [items]);

  // ----------------------------------------------
  // Derived Values
  // ----------------------------------------------

  const totalQuantity = useMemo(
    () => displayItems.reduce((total, entry) => total + entry.item.qty, 0),
    [displayItems],
  );

  // ----------------------------------------------
  // Empty State
  // ----------------------------------------------

  if (displayItems.length === 0) {
    return <EmptyCart />;
  }

  // ----------------------------------------------
  // Cart UI
  // ----------------------------------------------

  return (
    <main
      id="main"
      tabIndex={-1}
      dir="rtl"
      className="mx-auto max-w-6xl px-4 pb-32 pt-[7.75rem] xl:pt-[8.5rem] text-foreground outline-none sm:px-6 lg:pb-20"
    >
      {/* Header */}

      <header className="mb-8">
        <Link
          href="/designs"
          className="mb-5 inline-flex items-center gap-2 text-xs text-muted transition hover:text-cyan-400"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          ادامه خرید
        </Link>

        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 text-cyan-400">
              <ShoppingBag className="h-5 w-5" />

              <span className="text-xs font-bold">سبد خرید</span>
            </div>

            <h1 className="mt-3 text-2xl font-black tracking-tight sm:text-3xl">
              محصولات انتخاب‌شده
            </h1>

            <p className="mt-2 text-sm leading-7 text-muted">
              محصولات و طراحی‌های انتخابی خودت را پیش از ثبت سفارش بررسی کن.
            </p>
          </div>

          <div className="flex items-center gap-2 rounded-full border border-cyan-500/20 bg-cyan-500/[0.06] px-4 py-2 text-xs font-semibold text-cyan-400">
            <Package className="h-4 w-4" />
            {formatQuantity(totalQuantity)} عدد محصول
          </div>
        </div>
      </header>

      {/* Cart Content */}

      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_340px]">
        {/* Products */}

        <section className="min-w-0">
          <div className="mb-4 flex items-center justify-between gap-3">
            <h2 className="text-sm font-bold text-foreground">
              اقلام سبد خرید
            </h2>

            <span className="text-xs text-muted">
              {formatQuantity(displayItems.length)} محصول
            </span>
          </div>

          <ul className="space-y-4">
            {displayItems.map((entry) => (
              <CartItemCard
                key={entry.key}
                entry={entry}
                onIncrement={incrementQty}
                onDecrement={decrementQty}
                onRemove={removeItem}
              />
            ))}
          </ul>

          {/* Continue Shopping */}

          <Link
            href="/create"
            className="mt-5 inline-flex items-center gap-2 rounded-xl border border-border px-4 py-3 text-xs font-semibold text-muted transition hover:border-cyan-500/30 hover:text-cyan-400"
          >
            <Plus className="h-4 w-4" />
            افزودن طراحی جدید
          </Link>
        </section>

        {/* Summary */}

        <aside className="min-w-0 lg:sticky lg:top-24">
          <OrderSummary subtotal={subtotal} totalQuantity={totalQuantity} />

          {/* Trust Note */}

          <div className="mt-4 rounded-2xl border border-border bg-card/30 p-4">
            <div className="flex items-start gap-3">
              <Check className="mt-0.5 h-4 w-4 shrink-0 text-cyan-400" />

              <p className="text-xs leading-6 text-muted">
                قبل از پرداخت می‌توانی اطلاعات گیرنده و روش پرداخت را در صفحه
                تکمیل سفارش بررسی کنی.
              </p>
            </div>
          </div>
        </aside>
      </div>
    </main>
  );
}

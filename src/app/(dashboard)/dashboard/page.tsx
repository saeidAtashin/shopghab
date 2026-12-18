"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

import {
  CalendarDays,
  CheckCircle2,
  ChevronLeft,
  Clock3,
  CreditCard,
  FileText,
  Image as ImageIcon,
  MapPin,
  MessageCircle,
  Package,
  Palette,
  Phone,
  RefreshCw,
  Search,
  ShoppingBag,
  Truck,
  UserRound,
  X,
} from "lucide-react";

import SavedDesignCarousel from "@/app/components/dashboard/SavedDesignCarousel";
import ZoomableImage from "@/app/components/ui/ZoomableImage";

import { useAuth } from "@/app/context/AuthContext";
import { useSavedDesigns } from "@/app/hooks/useSavedDesigns";

import { apiRequest } from "@/lib/api-client";
import { formatToman } from "@/lib/shop";

import type { LinePreview } from "@/lib/shop/line-preview";

import {
  SITE_PHONE,
  SITE_PHONE_DISPLAY,
  SITE_WHATSAPP_URL,
} from "@/lib/seo/site";

// --------------------------------------------------
// Types
// --------------------------------------------------

type Order = {
  orderCode?: string;
  status?: string;
  amount?: number | string;
  createdAt?: string;
  previews?: LinePreview[];
  items?: unknown;

  [key: string]: unknown;
};

type OrderState = {
  requestKey: string;
  orders: Order[];
  error: string | null;
};

type OrderStatusMeta = {
  label: string;
  className: string;
};

type OrderImage = {
  src: string;
  alt: string;
};

type OrderDetail = {
  label: string;
  value: string;
  direction?: "ltr" | "rtl";
  icon: React.ReactNode;
};

// --------------------------------------------------
// Constants
// --------------------------------------------------

const STATUS_META: Record<string, OrderStatusMeta> = {
  paid: {
    label: "پرداخت شده",
    className: "border-emerald-500/20 bg-emerald-500/10 text-emerald-400",
  },

  receipt_uploaded: {
    label: "در انتظار بررسی رسید",
    className: "border-amber-500/20 bg-amber-500/10 text-amber-400",
  },

  confirmed: {
    label: "تأیید شده",
    className: "border-emerald-500/20 bg-emerald-500/10 text-emerald-400",
  },

  pending: {
    label: "در انتظار پرداخت",
    className: "border-amber-500/20 bg-amber-500/10 text-amber-400",
  },

  payment_pending: {
    label: "در انتظار پرداخت",
    className: "border-amber-500/20 bg-amber-500/10 text-amber-400",
  },

  processing: {
    label: "در حال آماده‌سازی",
    className: "border-cyan-500/20 bg-cyan-500/10 text-cyan-400",
  },

  preparing: {
    label: "در حال آماده‌سازی",
    className: "border-cyan-500/20 bg-cyan-500/10 text-cyan-400",
  },

  shipped: {
    label: "ارسال شده",
    className: "border-blue-500/20 bg-blue-500/10 text-blue-400",
  },

  delivered: {
    label: "تحویل داده شده",
    className: "border-emerald-500/20 bg-emerald-500/10 text-emerald-400",
  },

  cancelled: {
    label: "لغو شده",
    className: "border-red-500/20 bg-red-500/10 text-red-400",
  },

  failed: {
    label: "پرداخت ناموفق",
    className: "border-red-500/20 bg-red-500/10 text-red-400",
  },

  rejected: {
    label: "رد شده",
    className: "border-red-500/20 bg-red-500/10 text-red-400",
  },
};

const PAYMENT_METHOD_LABELS: Record<string, string> = {
  zarinpal: "پرداخت آنلاین زرین‌پال",
  online: "پرداخت آنلاین",
  card_to_card: "کارت به کارت",
  card: "کارت به کارت",
  bank_transfer: "واریز بانکی",
  digipay: "دیجی‌پی",
  torobpay: "ترب‌پی",
  snappay: "اسنپ‌پی",
};

// --------------------------------------------------
// Helpers
// --------------------------------------------------

function isPhoneLikeName(value: string): boolean {
  const normalized = value
    .replace(/[۰-۹]/g, (digit) => String("۰۱۲۳۴۵۶۷۸۹".indexOf(digit)))
    .replace(/[٠-٩]/g, (digit) => String("٠١٢٣٤٥٦٧٨٩".indexOf(digit)));

  if (!/^[+\d\s()-]+$/.test(normalized)) {
    return false;
  }

  const digits = normalized.replace(/\D/g, "");

  return digits.length >= 10 && digits.length <= 13;
}

function getUserDisplayName(user: unknown): string {
  if (!isRecord(user)) {
    return "کاربر عزیز";
  }

  const fullName = firstString(user.full_name);

  const firstName = firstString(user.first_name);
  const lastName = firstString(user.last_name);

  const combinedName = [firstName, lastName].filter(Boolean).join(" ");

  const name = firstString(user.name);

  const candidates = [fullName, combinedName, name];

  return (
    candidates.find((candidate) => candidate && !isPhoneLikeName(candidate)) ??
    "کاربر عزیز"
  );
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function firstString(...values: unknown[]): string | undefined {
  for (const value of values) {
    if (typeof value === "string" && value.trim()) {
      return value.trim();
    }
  }

  return undefined;
}

function readNumber(value: unknown): number | undefined {
  if (typeof value === "number" && Number.isFinite(value)) {
    return value;
  }

  if (typeof value === "string") {
    const normalized = value.replace(/[,\s]/g, "");
    const parsed = Number(normalized);

    if (Number.isFinite(parsed)) {
      return parsed;
    }
  }

  return undefined;
}

function formatQuantity(quantity: number): string {
  return new Intl.NumberFormat("fa-IR").format(quantity);
}

function getOrderCode(order: Order): string {
  return firstString(order.orderCode, order.code) ?? "";
}

function getOrderStatus(status?: string): OrderStatusMeta {
  const normalized = status?.trim().toLowerCase() ?? "";

  return (
    STATUS_META[normalized] ?? {
      label: status || "وضعیت نامشخص",
      className: "border-border bg-white/5 text-muted",
    }
  );
}

function formatOrderDate(value?: string): string {
  if (!value) return "تاریخ نامشخص";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "تاریخ نامشخص";
  }

  return new Intl.DateTimeFormat("fa-IR", {
    year: "numeric",
    month: "long",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
}

function getPaymentMethodLabel(value: unknown): string | undefined {
  if (typeof value !== "string" || !value.trim()) {
    return undefined;
  }

  const normalized = value.trim().toLowerCase();

  return PAYMENT_METHOD_LABELS[normalized] ?? value;
}

function getOrderField(order: Order, ...keys: string[]): string | undefined {
  return firstString(...keys.map((key) => order[key]));
}

// --------------------------------------------------
// Order Items
// --------------------------------------------------

function getOrderItems(order: Order): unknown[] {
  const rawItems = order.items ?? order.orderItems ?? order.cartItems;

  if (Array.isArray(rawItems)) {
    return rawItems;
  }

  if (typeof rawItems === "string") {
    try {
      const parsed: unknown = JSON.parse(rawItems);

      if (Array.isArray(parsed)) {
        return parsed;
      }
    } catch {
      return [];
    }
  }

  return [];
}

function getOrderItemTitle(item: unknown, index: number): string {
  if (typeof item === "string" && item.trim()) {
    return item.trim();
  }

  if (!isRecord(item)) {
    return `محصول ${formatQuantity(index + 1)}`;
  }

  const title = firstString(
    item.title,
    item.name,
    item.productName,
    item.productTitle,
    item.designTitle,
    item.modelTitle,
  );

  if (title) return title;

  switch (item.kind) {
    case "ready":
      return "قاب آماده";

    case "catalog":
      return "طرح پیش‌ساخته";

    case "custom":
      return "طرح اختصاصی";

    default:
      return `محصول ${formatQuantity(index + 1)}`;
  }
}

function getOrderItemSubtitle(item: unknown): string | undefined {
  if (!isRecord(item)) return undefined;

  return firstString(
    item.phoneModel,
    item.modelName,
    item.modelLabel,
    item.variantName,
    item.description,
  );
}

function getOrderItemQuantity(item: unknown): number | undefined {
  if (!isRecord(item)) return undefined;

  return readNumber(item.qty ?? item.quantity);
}

function getOrderItemAmount(item: unknown): number | undefined {
  if (!isRecord(item)) return undefined;

  const directTotal = readNumber(
    item.lineTotal ?? item.totalPrice ?? item.total,
  );

  if (directTotal !== undefined) {
    return directTotal;
  }

  const unitPrice = readNumber(item.unitPrice ?? item.price);

  const quantity = getOrderItemQuantity(item) ?? 1;

  if (unitPrice !== undefined) {
    return unitPrice * quantity;
  }

  return undefined;
}

// --------------------------------------------------
// Order Images
// --------------------------------------------------

function getOrderImages(order: Order): OrderImage[] {
  const previews = Array.isArray(order.previews) ? order.previews : [];

  const previewImages = previews
    .filter((preview): preview is LinePreview =>
      Boolean(preview && typeof preview.src === "string" && preview.src),
    )
    .map((preview) => ({
      src: preview.src,
      alt: preview.alt || "تصویر محصول سفارش",
    }));

  if (previewImages.length > 0) {
    return previewImages;
  }

  const images: OrderImage[] = [];

  for (const item of getOrderItems(order)) {
    if (!isRecord(item)) continue;

    const nestedPreview = isRecord(item.preview) ? item.preview : null;

    const src = firstString(
      item.imageUrl,
      item.thumbnailUrl,
      item.image,
      item.src,
      nestedPreview?.src,
    );

    if (!src) continue;

    const alt =
      firstString(item.alt, item.title, item.name, item.productName) ??
      "تصویر محصول سفارش";

    if (!images.some((image) => image.src === src)) {
      images.push({ src, alt });
    }
  }

  return images;
}

// --------------------------------------------------
// Merge Orders
// --------------------------------------------------

function mergeOrders(remote: Order[], local: Order[]): Order[] {
  const byCode = new Map<string, Order>();

  for (const order of remote) {
    const code = getOrderCode(order);

    if (code) {
      byCode.set(code, order);
    }
  }

  for (const order of local) {
    const code = getOrderCode(order);

    if (!code) continue;

    const existing = byCode.get(code);

    if (!existing) {
      byCode.set(code, order);
      continue;
    }

    // Remote data remains authoritative.
    // Local data fills missing images and item information.

    byCode.set(code, {
      ...order,
      ...existing,

      previews: existing.previews?.length ? existing.previews : order.previews,

      items: getOrderItems(existing).length > 0 ? existing.items : order.items,
    });
  }

  return [...byCode.values()].sort((a, b) => {
    const dateA = new Date(a.createdAt ?? "").getTime();
    const dateB = new Date(b.createdAt ?? "").getTime();

    const safeA = Number.isNaN(dateA) ? 0 : dateA;
    const safeB = Number.isNaN(dateB) ? 0 : dateB;

    return safeB - safeA;
  });
}

// --------------------------------------------------
// Data Fetching
// --------------------------------------------------

async function fetchDashboardOrders(phone: string): Promise<Order[]> {
  const remotePromise = apiRequest<{ orders?: Order[] }>("/shop/orders").then(
    (result) => result.orders ?? [],
  );

  const localPromise: Promise<Order[]> = phone
    ? fetch(`/api/shop/orders/mine?phone=${encodeURIComponent(phone)}`).then(
        async (response) => {
          const body = (await response.json().catch(() => null)) as {
            orders?: Order[];
            error?: string;
          } | null;

          if (!response.ok) {
            throw new Error(
              body?.error || "دریافت سفارش‌های ثبت‌شده ناموفق بود.",
            );
          }

          return body?.orders ?? [];
        },
      )
    : Promise.resolve([]);

  const [remoteResult, localResult] = await Promise.allSettled([
    remotePromise,
    localPromise,
  ]);

  const remoteFailed = remoteResult.status === "rejected";
  const localFailed = localResult.status === "rejected";

  // If both available sources fail, surface an error.
  if (remoteFailed && (!phone || localFailed)) {
    throw new Error("دریافت سفارش‌ها با خطا مواجه شد.");
  }

  const remote = remoteResult.status === "fulfilled" ? remoteResult.value : [];

  const local = localResult.status === "fulfilled" ? localResult.value : [];

  return mergeOrders(remote, local);
}

// --------------------------------------------------
// Small Components
// --------------------------------------------------

function ActionLink({
  href,
  icon,
  children,
  external = false,
  className = "",
}: {
  href: string;
  icon: React.ReactNode;
  children: React.ReactNode;
  external?: boolean;
  className?: string;
}) {
  const classes =
    "inline-flex min-h-12 items-center justify-center gap-2 rounded-xl border px-4 py-3 text-sm font-bold transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400 " +
    className;

  if (external) {
    return (
      <a
        href={href}
        target="_blank"
        rel="noopener noreferrer"
        className={classes}
      >
        {icon}
        {children}
      </a>
    );
  }

  if (href.startsWith("tel:")) {
    return (
      <a href={href} className={classes}>
        {icon}
        {children}
      </a>
    );
  }

  return (
    <Link href={href} className={classes}>
      {icon}
      {children}
    </Link>
  );
}

function OrderSkeleton() {
  return (
    <div className="space-y-4" aria-label="در حال دریافت سفارش‌ها">
      {[1, 2].map((item) => (
        <div
          key={item}
          className="animate-pulse rounded-3xl border border-white/[0.07] bg-[#0B1020] p-5 sm:p-6"
        >
          <div className="flex items-center justify-between gap-4">
            <div className="space-y-3">
              <div className="h-3 w-20 rounded bg-white/10" />
              <div className="h-5 w-36 rounded bg-white/10" />
            </div>

            <div className="h-7 w-24 rounded-full bg-white/10" />
          </div>

          <div className="mt-6 flex gap-3">
            {[1, 2, 3].map((image) => (
              <div
                key={image}
                className="h-24 w-20 rounded-xl bg-white/[0.06]"
              />
            ))}
          </div>

          <div className="mt-6 h-16 rounded-xl bg-white/[0.05]" />
        </div>
      ))}
    </div>
  );
}

function EmptyOrders() {
  return (
    <div className="rounded-3xl border border-white/[0.07] bg-[#0B1020] px-5 py-14 text-center">
      <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl border border-cyan-500/15 bg-cyan-500/10 text-cyan-400">
        <ShoppingBag className="h-7 w-7" />
      </div>

      <h3 className="mt-5 text-lg font-bold text-white">
        هنوز سفارشی ثبت نکرده‌اید
      </h3>

      <p className="mx-auto mt-2 max-w-sm text-sm leading-7 text-muted">
        بعد از ثبت اولین سفارش، وضعیت پرداخت، تصاویر محصولات و جزئیات
        سفارش‌هایتان را از همین قسمت دنبال کنید.
      </p>

      <Link
        href="/create"
        className="mt-6 inline-flex items-center gap-2 rounded-xl bg-cyan-500 px-5 py-3 text-sm font-bold text-black transition hover:bg-cyan-400"
      >
        شروع طراحی قاب
        <ChevronLeft className="h-4 w-4" />
      </Link>
    </div>
  );
}

function OrderDetailGrid({ details }: { details: OrderDetail[] }) {
  if (details.length === 0) return null;

  return (
    <div className="grid gap-3 sm:grid-cols-2">
      {details.map((detail) => (
        <div
          key={detail.label}
          className="flex min-w-0 items-start gap-3 rounded-xl border border-white/[0.06] bg-white/[0.02] p-3"
        >
          <span className="mt-0.5 shrink-0 text-cyan-400">{detail.icon}</span>

          <div className="min-w-0 flex-1">
            <p className="text-[11px] text-muted">{detail.label}</p>

            <p
              dir={detail.direction ?? "rtl"}
              className="mt-1 break-words text-sm leading-6 text-[#D5D8E3]"
            >
              {detail.value}
            </p>
          </div>
        </div>
      ))}
    </div>
  );
}

// --------------------------------------------------
// Order Card
// --------------------------------------------------

function OrderCard({ order }: { order: Order }) {
  const orderCode = getOrderCode(order);
  const status = getOrderStatus(order.status);

  const images = getOrderImages(order);
  const items = getOrderItems(order);

  const amount = readNumber(order.amount);

  const customerName = getOrderField(
    order,
    "customerName",
    "recipientName",
    "name",
    "fullName",
  );

  const phone = getOrderField(order, "phone", "phoneNumber", "mobile");

  const address = getOrderField(
    order,
    "shippingAddress",
    "address",
    "deliveryAddress",
  );

  const note = getOrderField(order, "note", "description", "customerNote");

  const trackingCode = getOrderField(
    order,
    "trackingCode",
    "shippingCode",
    "postTrackingCode",
  );

  const paymentMethod = getPaymentMethodLabel(
    order.paymentMethod ?? order.payment_method,
  );

  const details: OrderDetail[] = [];

  if (customerName) {
    details.push({
      label: "گیرنده",
      value: customerName,
      icon: <UserRound className="h-4 w-4" />,
    });
  }

  if (phone) {
    details.push({
      label: "شماره تماس",
      value: phone,
      direction: "ltr",
      icon: <Phone className="h-4 w-4" />,
    });
  }

  if (paymentMethod) {
    details.push({
      label: "روش پرداخت",
      value: paymentMethod,
      icon: <CreditCard className="h-4 w-4" />,
    });
  }

  if (trackingCode) {
    details.push({
      label: "کد رهگیری ارسال",
      value: trackingCode,
      direction: "ltr",
      icon: <Truck className="h-4 w-4" />,
    });
  }

  if (address) {
    details.push({
      label: "آدرس تحویل",
      value: address,
      icon: <MapPin className="h-4 w-4" />,
    });
  }

  if (note) {
    details.push({
      label: "توضیحات سفارش",
      value: note,
      icon: <FileText className="h-4 w-4" />,
    });
  }

  return (
    <article className="overflow-hidden rounded-3xl border border-white/[0.08] bg-[#0B1020] shadow-[0_12px_40px_rgba(0,0,0,0.12)] transition-colors hover:border-cyan-500/20">
      {/* Order Header */}

      <div className="flex flex-col gap-4 border-b border-white/[0.07] p-5 sm:flex-row sm:items-center sm:justify-between sm:px-6">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs text-muted">کد سفارش</span>

            <span
              dir="ltr"
              className="text-lg font-black tracking-wide text-cyan-400"
            >
              {orderCode || "نامشخص"}
            </span>
          </div>

          <div className="mt-2 flex flex-wrap items-center gap-2 text-xs text-muted">
            <CalendarDays className="h-3.5 w-3.5" />
            <span>{formatOrderDate(order.createdAt)}</span>
          </div>
        </div>

        <div className="flex items-center justify-between gap-3 sm:justify-end">
          <span
            className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-semibold ${status.className}`}
          >
            {order.status === "paid" ||
            order.status === "confirmed" ||
            order.status === "delivered" ? (
              <CheckCircle2 className="h-3.5 w-3.5" />
            ) : (
              <Clock3 className="h-3.5 w-3.5" />
            )}

            {status.label}
          </span>
        </div>
      </div>

      <div className="space-y-6 p-5 sm:p-6">
        {/* Product Images */}

        {images.length > 0 && (
          <section>
            <div className="mb-3 flex items-center gap-2">
              <ImageIcon className="h-4 w-4 text-cyan-400" />

              <h3 className="text-sm font-bold text-white">تصاویر سفارش</h3>

              <span className="text-xs text-muted">
                ({formatQuantity(images.length)})
              </span>
            </div>

            <div className="flex flex-wrap gap-3">
              {images.map((image, index) => (
                <div
                  key={`${orderCode}-image-${index}`}
                  className="h-28 w-24 overflow-hidden rounded-xl border border-white/[0.08] bg-[#060A15] sm:h-32 sm:w-28"
                >
                  <ZoomableImage
                    src={image.src}
                    alt={image.alt}
                    className="h-full w-full"
                    imgClassName="h-full w-full object-contain"
                  />
                </div>
              ))}
            </div>
          </section>
        )}

        {/* Order Items */}

        {items.length > 0 && (
          <section>
            <div className="mb-3 flex items-center gap-2">
              <Package className="h-4 w-4 text-cyan-400" />

              <h3 className="text-sm font-bold text-white">اقلام سفارش</h3>
            </div>

            <div className="overflow-hidden rounded-xl border border-white/[0.07]">
              <div className="divide-y divide-white/[0.06]">
                {items.map((item, index) => {
                  const title = getOrderItemTitle(item, index);
                  const subtitle = getOrderItemSubtitle(item);
                  const quantity = getOrderItemQuantity(item);
                  const itemAmount = getOrderItemAmount(item);

                  return (
                    <div
                      key={`${orderCode}-item-${index}`}
                      className="flex flex-wrap items-center justify-between gap-3 p-4"
                    >
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-semibold text-[#E6E9F2]">
                          {title}
                        </p>

                        {subtitle && (
                          <p className="mt-1 text-xs text-muted">{subtitle}</p>
                        )}

                        {quantity !== undefined && (
                          <p className="mt-2 text-xs text-muted">
                            تعداد: {formatQuantity(quantity)}
                          </p>
                        )}
                      </div>

                      {itemAmount !== undefined && (
                        <p className="shrink-0 text-sm font-bold text-cyan-400">
                          {formatToman(itemAmount)}
                        </p>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          </section>
        )}

        {/* Order Details */}

        {details.length > 0 && (
          <section>
            <div className="mb-3 flex items-center gap-2">
              <FileText className="h-4 w-4 text-cyan-400" />

              <h3 className="text-sm font-bold text-white">اطلاعات سفارش</h3>
            </div>

            <OrderDetailGrid details={details} />
          </section>
        )}

        {/* Total */}

        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-cyan-500/15 bg-cyan-500/[0.045] p-4">
          <div>
            <p className="text-xs text-muted">مبلغ سفارش</p>

            <p className="mt-1 text-lg font-black text-white">
              {amount !== undefined ? formatToman(amount) : "در دسترس نیست"}
            </p>
          </div>

          <div className="flex items-center gap-2 text-xs text-muted">
            <ShieldCheckIcon />
            اطلاعات ثبت‌شده سفارش
          </div>
        </div>
      </div>
    </article>
  );
}

function ShieldCheckIcon() {
  return <CheckCircle2 className="h-4 w-4 text-emerald-400" />;
}

function AccountStat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-2xl border border-white/[0.06] bg-white/[0.035] px-3 py-3">
      <dt className="text-[11px] text-[#929DB3]">{label}</dt>
      <dd className="mt-1 text-lg font-black text-white">{value}</dd>
    </div>
  );
}

// --------------------------------------------------
// Main Page
// --------------------------------------------------

export default function DashboardPage() {
  const router = useRouter();

  const { user, loading: authLoading } = useAuth();

  const [refreshVersion, setRefreshVersion] = useState(0);

  const [ordersState, setOrdersState] = useState<OrderState>({
    requestKey: "",
    orders: [],
    error: null,
  });

  const userRole = user?.role;

  const userPhone = user?.phone ?? user?.phone_number ?? "";

  const { favorites, recent, removeFavorite, removeRecent } = useSavedDesigns(userPhone);

  const userKey = userPhone || user?.name || "account";

  const orderRequestKey = `${userRole ?? "anonymous"}:${userKey}:${refreshVersion}`;

  const ordersLoading =
    userRole === "user" && ordersState.requestKey !== orderRequestKey;

  const orders = ordersState.orders;

  // ----------------------------------------------
  // Admin Redirect
  // ----------------------------------------------

  useEffect(() => {
    if (!authLoading && userRole === "admin") {
      router.replace("/admin");
    }
  }, [authLoading, userRole, router]);

  // ----------------------------------------------
  // Load Orders
  // ----------------------------------------------

  useEffect(() => {
    if (authLoading || userRole !== "user") {
      return;
    }

    let cancelled = false;

    fetchDashboardOrders(userPhone).then(
      (loadedOrders) => {
        if (cancelled) return;

        setOrdersState({
          requestKey: orderRequestKey,
          orders: loadedOrders,
          error: null,
        });
      },
      (error: unknown) => {
        if (cancelled) return;

        setOrdersState({
          requestKey: orderRequestKey,
          orders: [],
          error:
            error instanceof Error
              ? error.message
              : "دریافت سفارش‌ها ناموفق بود.",
        });
      },
    );

    return () => {
      cancelled = true;
    };
  }, [authLoading, userRole, userPhone, orderRequestKey]);

  // ----------------------------------------------
  // Derived User Information
  // ----------------------------------------------

  const displayName = getUserDisplayName(user);

  const displayPhone = firstString(user?.phone, user?.phone_number);
  // ----------------------------------------------
  // Loading
  // ----------------------------------------------

  if (authLoading) {
    return (
      <main
        id="main"
        tabIndex={-1}
        className="flex min-h-screen items-center justify-center bg-[#030510] text-foreground"
      >
        <div className="flex flex-col items-center gap-4">
          <div className="h-9 w-9 animate-spin rounded-full border-2 border-cyan-500/20 border-t-cyan-400" />

          <p className="text-sm text-muted">در حال بررسی حساب کاربری...</p>
        </div>
      </main>
    );
  }

  // ----------------------------------------------
  // Unauthorized
  // ----------------------------------------------

  if (!user || user.role !== "user") {
    if (user?.role === "admin") return null;

    return (
      <main
        id="main"
        tabIndex={-1}
        className="flex min-h-[70vh] items-center justify-center bg-[#030510] px-4 text-foreground"
      >
        <div className="max-w-sm text-center">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl border border-red-500/20 bg-red-500/10 text-red-400">
            <X className="h-7 w-7" />
          </div>

          <h1 className="mt-5 text-2xl font-black text-white">
            دسترسی امکان‌پذیر نیست
          </h1>

          <p className="mt-3 text-sm leading-7 text-muted">
            برای مشاهده پنل کاربری ابتدا وارد حساب خود شوید.
          </p>

          <Link
            href="/"
            className="mt-6 inline-flex items-center gap-2 rounded-xl bg-cyan-500 px-5 py-3 text-sm font-bold text-black transition hover:bg-cyan-400"
          >
            بازگشت به فروشگاه
            <ChevronLeft className="h-4 w-4" />
          </Link>
        </div>
      </main>
    );
  }

  // ----------------------------------------------
  // Dashboard UI
  // ----------------------------------------------

  return (
    <main
      id="main"
      tabIndex={-1}
      className="min-h-screen bg-[#030510] pb-20 pt-[7.75rem] xl:pt-[8.5rem] text-foreground outline-none"
    >
      <div className="mx-auto max-w-5xl px-4 sm:px-6">
        {/* Header */}

        <header className="relative mb-8 overflow-hidden rounded-3xl border border-cyan-500/10 bg-gradient-to-br from-[#101A32] via-[#0B1224] to-[#080D19] p-6 sm:p-8">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -left-20 -top-20 h-64 w-64 rounded-full bg-cyan-500/[0.07] blur-[80px]"
          />

          <div className="relative">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <span className="inline-flex items-center gap-2 rounded-full border border-cyan-500/20 bg-cyan-500/10 px-3 py-1.5 text-xs font-semibold text-cyan-400">
                  <UserRound className="h-3.5 w-3.5" />
                  پنل کاربری
                </span>

                <h1 className="mt-5 text-2xl font-black tracking-tight text-white sm:text-3xl">
                  سلام {displayName}
                </h1>

                <p className="mt-2 text-sm leading-7 text-[#929DB3]">
                  از اینجا می‌توانی سفارش‌ها و طراحی‌های خودت را مدیریت کنی.
                </p>

                {displayPhone && (
                  <p
                    dir="ltr"
                    className="mt-3 w-fit rounded-lg bg-white/[0.04] px-3 py-1.5 text-xs text-[#B9C1D3]"
                  >
                    {displayPhone}
                  </p>
                )}
              </div>

              <div className="hidden h-20 w-20 items-center justify-center rounded-3xl border border-cyan-500/15 bg-cyan-500/[0.07] text-cyan-400 sm:flex">
                <ShoppingBag className="h-9 w-9" />
              </div>
            </div>

            <dl className="relative mt-6 grid grid-cols-3 gap-3">
              <AccountStat
                label="سفارش‌ها"
                value={ordersLoading ? "…" : orders.length.toLocaleString("fa-IR")}
              />
              <AccountStat
                label="علاقه‌مندی"
                value={favorites.length.toLocaleString("fa-IR")}
              />
              <AccountStat
                label="بازدیدها"
                value={recent.length.toLocaleString("fa-IR")}
              />
            </dl>
          </div>
        </header>

        <SavedDesignCarousel
          id="favorite-designs"
          title="علاقه‌مندی‌ها"
          description="طرح‌هایی که نشان کرده‌اید"
          empty="هنوز طرحی را به علاقه‌مندی اضافه نکرده‌اید. از کارت طرح یا صفحه آن، قلب را بزنید."
          items={favorites}
          onRemove={removeFavorite}
        />

        <SavedDesignCarousel
          id="recent-designs"
          title="قبلاً مشاهده‌شده"
          description="آخرین طرح‌هایی که باز کرده‌اید"
          empty="هنوز طرحی را باز نکرده‌اید. با دیدن یک طرح، اینجا نمایش داده می‌شود."
          items={recent}
          onRemove={removeRecent}
        />

        {/* Orders */}

        <section>
          <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
            <div>
              <h2 className="text-xl font-black text-white sm:text-2xl">
                سفارش‌های من
              </h2>

              <p className="mt-2 text-xs leading-6 text-muted">
                مشاهده وضعیت، تصاویر و جزئیات سفارش‌های ثبت‌شده
              </p>
            </div>

            <button
              type="button"
              onClick={() => setRefreshVersion((value) => value + 1)}
              disabled={ordersLoading}
              className="inline-flex items-center gap-2 rounded-xl border border-white/[0.08] bg-white/[0.035] px-4 py-2.5 text-xs font-semibold text-[#C6CDDD] transition hover:border-cyan-500/30 hover:text-cyan-400 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <RefreshCw
                className={`h-3.5 w-3.5 ${ordersLoading ? "animate-spin" : ""}`}
              />
              بروزرسانی
            </button>
          </div>

          {ordersLoading ? (
            <OrderSkeleton />
          ) : ordersState.error ? (
            <div
              role="alert"
              className="rounded-3xl border border-red-500/20 bg-red-500/[0.045] p-6 text-center"
            >
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-red-500/10 text-red-400">
                <X className="h-6 w-6" />
              </div>

              <h3 className="mt-4 font-bold text-white">
                دریافت سفارش‌ها ناموفق بود
              </h3>

              <p className="mt-2 text-sm leading-6 text-muted">
                {ordersState.error}
              </p>

              <button
                type="button"
                onClick={() => setRefreshVersion((value) => value + 1)}
                className="mt-5 inline-flex items-center gap-2 rounded-xl bg-cyan-500 px-5 py-3 text-sm font-bold text-black transition hover:bg-cyan-400"
              >
                <RefreshCw className="h-4 w-4" />
                تلاش مجدد
              </button>
            </div>
          ) : orders.length === 0 ? (
            <EmptyOrders />
          ) : (
            <div className="space-y-5">
              {orders.map((order, index) => (
                <OrderCard key={getOrderCode(order) || index} order={order} />
              ))}
            </div>
          )}
        </section>

        {/* Quick Actions */}

        <section aria-label="دسترسی‌های سریع" className="mb-12">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-sm font-bold text-white">دسترسی سریع</h2>
          </div>

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
            <ActionLink
              href={`tel:${SITE_PHONE}`}
              icon={<Phone className="h-4 w-4" />}
              className="border-cyan-500/20 bg-cyan-500/10 text-cyan-300 hover:bg-cyan-500/15"
            >
              پشتیبانی
            </ActionLink>

            <ActionLink
              href={SITE_WHATSAPP_URL}
              external
              icon={<MessageCircle className="h-4 w-4" />}
              className="border-emerald-500/20 bg-emerald-500/[0.07] text-emerald-300 hover:bg-emerald-500/10"
            >
              واتساپ
            </ActionLink>

            <ActionLink
              href="/tracking"
              icon={<Search className="h-4 w-4" />}
              className="border-white/[0.08] bg-white/[0.035] text-[#D5D8E3] hover:border-cyan-500/30"
            >
              پیگیری سفارش
            </ActionLink>

            <ActionLink
              href="/dashboard/designs"
              icon={<Palette className="h-4 w-4" />}
              className="border-cyan-500/20 bg-cyan-500/[0.07] text-cyan-300 hover:bg-cyan-500/10"
            >
              طراحی‌های من
            </ActionLink>

            <ActionLink
              href="/create"
              icon={<ShoppingBag className="h-4 w-4" />}
              className="border-white/[0.08] bg-white/[0.035] text-[#D5D8E3] hover:border-cyan-500/30"
            >
              طراحی جدید
            </ActionLink>
          </div>
        </section>

        {/* Support Note */}

        <div className="mt-10 flex items-start gap-3 rounded-2xl border border-white/[0.06] bg-white/[0.025] p-4">
          <MessageCircle className="mt-0.5 h-5 w-5 shrink-0 text-cyan-400" />

          <div>
            <p className="text-sm font-semibold text-[#DCE1EF]">
              سؤالی درباره سفارش داری؟
            </p>

            <p className="mt-1 text-xs leading-6 text-muted">
              برای پیگیری وضعیت سفارش یا دریافت راهنمایی می‌توانی با پشتیبانی
              فروشگاه تماس بگیری.
            </p>

            <a
              href={SITE_WHATSAPP_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-2 inline-flex items-center gap-1.5 text-xs font-bold text-cyan-400 transition hover:text-cyan-300"
            >
              ارتباط با پشتیبانی
              <ChevronLeft className="h-3.5 w-3.5" />
            </a>
          </div>
        </div>
      </div>
    </main>
  );
}

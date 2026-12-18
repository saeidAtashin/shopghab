"use client";

import { useEffect, useState, use } from "react";
import Link from "next/link";
import { verifyDigiPayPayment } from "@/lib/payments/digipay";
import { verifyTorobPayPayment } from "@/lib/payments/torobpay";
import { verifyZarinPalPayment } from "@/lib/payments/zarinpal";
import { useShopCart } from "@/app/context/ShopCartContext";

type Props = {
  searchParams: Promise<{
    orderId?: string;
    Authority?: string;
    Status?: string;
    local?: string;
    code?: string;
    method?: string;
  }>;
};

export default function PaymentCallbackPage({ searchParams }: Props) {
  const params = use(searchParams);
  const { clearCart } = useShopCart();
  const [status, setStatus] = useState<"loading" | "success" | "failed">(
    "loading",
  );
  const [refId, setRefId] = useState<string | null>(null);
  const [failureMessage, setFailureMessage] = useState<string | null>(null);

  useEffect(() => {
    function clearCartAfterPaid() {
      const orderKey = params.orderId || params.code || "local";
      const storageKey = `shop-cart-cleared:${orderKey}`;
      if (localStorage.getItem(storageKey)) return;
      clearCart();
      localStorage.setItem(storageKey, "1");
    }

    async function verify() {
      if (params.local === "1") {
        clearCartAfterPaid();
        setStatus("success");
        return;
      }
      if (params.method === "torob" || params.method === "digipay") {
        if (!params.orderId) {
          setStatus("failed");
          return;
        }
        const verify =
          params.method === "digipay" ? verifyDigiPayPayment : verifyTorobPayPayment;
        const paidPath =
          params.method === "digipay"
            ? "/api/shop/orders/digipay-paid"
            : "/api/shop/orders/torob-paid";
        try {
          const result = await verify(params.orderId);
          if (result.success !== true) {
            setFailureMessage(result.message ?? null);
            setStatus("failed");
            return;
          }
          await fetch(paidPath, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ orderId: params.orderId }),
          }).catch(() => undefined);
          clearCartAfterPaid();
          setStatus("success");
          setRefId(result.refId ?? null);
        } catch (error) {
          setFailureMessage(
            error instanceof Error ? error.message : null,
          );
          setStatus("failed");
        }
        return;
      }
      if (!params.orderId || !params.Authority) {
        setStatus("failed");
        return;
      }
      try {
        const result = await verifyZarinPalPayment(
          params.Authority,
          params.orderId,
        );
        if (result.success) {
          clearCartAfterPaid();
          setStatus("success");
          setRefId(result.refId ?? null);
        } else {
          setStatus("failed");
        }
      } catch {
        setStatus("failed");
      }
    }
    void verify();
  }, [params, clearCart]);

  return (
    <div className="mx-auto max-w-lg px-4 pt-32 pb-16 text-center">
      {status === "loading" ? (
        <p className="text-muted">در حال بررسی پرداخت...</p>
      ) : status === "success" ? (
        <>
          <div className="mx-auto mb-6 flex h-16 w-16 items-center justify-center rounded-full bg-emerald-500/20 text-3xl">
            ✓
          </div>
          <h1 className="text-2xl font-black text-foreground">
            {params.method === "card" ? "رسید ثبت شد" : "پرداخت موفق"}
          </h1>
          <p className="mt-3 text-muted">
            {params.method === "card"
              ? "سفارش شما با تصویر رسید ثبت شد و پس از بررسی تایید می‌شود"
              : "سفارش شما ثبت شد"}
            {params.code ? ` — کد: ${params.code}` : ""}
          </p>
          {refId ? (
            <p className="mt-2 text-sm text-muted">شماره پیگیری: {refId}</p>
          ) : null}
          <Link
            href="/dashboard"
            className="mt-8 inline-block rounded-xl bg-cyan-500 px-8 py-3 text-sm font-bold text-black"
          >
            پیگیری سفارش
          </Link>
        </>
      ) : (
        <>
          <div className="mx-auto mb-6 flex h-16 w-16 items-center justify-center rounded-full bg-red-500/20 text-3xl text-red-400">
            ✕
          </div>
          <h1 className="text-2xl font-black text-foreground">پرداخت ناموفق</h1>
          <p className="mt-3 text-muted">
            {failureMessage || "لطفاً دوباره تلاش کنید"}
          </p>
          <Link
            href="/checkout"
            className="mt-8 inline-block rounded-xl border border-border px-8 py-3 text-sm font-bold text-foreground"
          >
            بازگشت به تسویه
          </Link>
        </>
      )}
    </div>
  );
}

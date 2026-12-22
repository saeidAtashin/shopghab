"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";

import AdminSelect from "@/app/components/admin/AdminSelect";
import { adminJson } from "@/app/components/admin/AdminShell";
import { albumCdHeroThumb, type AlbumCdProduct, type AlbumCdStatus } from "@/lib/original-album-cd/schema";
import { formatToman } from "@/lib/shop/format";

const STATUS_LABEL: Record<AlbumCdStatus, string> = {
  draft: "پیش‌نویس",
  published: "منتشر شده",
  archived: "بایگانی",
};

type ListResponse = {
  items: AlbumCdProduct[];
  total: number;
  page: number;
  pageCount: number;
};

export default function AlbumCdAdminList() {
  const [items, setItems] = useState<AlbumCdProduct[]>([]);
  const [page, setPage] = useState(1);
  const [pageCount, setPageCount] = useState(1);
  const [total, setTotal] = useState(0);
  const [q, setQ] = useState("");
  const [status, setStatus] = useState("all");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  useEffect(() => {
    const params = new URLSearchParams();
    if (q.trim()) params.set("q", q.trim());
    if (status !== "all") params.set("status", status);
    params.set("page", String(page));

    const timer = window.setTimeout(() => {
      setLoading(true);
      setError("");
      void adminJson<ListResponse>(`/api/admin/original-album-cd?${params.toString()}`)
        .then((body) => {
          setItems(body.items);
          setPageCount(body.pageCount);
          setTotal(body.total);
        })
        .catch((reason: unknown) => {
          setItems([]);
          setError(reason instanceof Error ? reason.message : "خطا در دریافت محصولات");
        })
        .finally(() => setLoading(false));
    }, 250);

    return () => window.clearTimeout(timer);
  }, [q, status, page]);

  async function changeStatus(product: AlbumCdProduct, next: AlbumCdStatus) {
    setNotice("");
    setError("");
    try {
      const body = await adminJson<{ product: AlbumCdProduct }>(`/api/admin/original-album-cd/${product.id}`, {
        method: "PATCH",
        body: JSON.stringify({ status: next }),
      });
      setItems((current) => current.map((item) => (item.id === product.id ? body.product : item)));
      setNotice("وضعیت محصول ذخیره شد.");
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "ذخیره وضعیت انجام نشد");
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-muted">{total} محصول</p>
        <Link
          href="/admin/original_album_cd/new"
          className="rounded-2xl bg-cyan-500 px-4 py-2 text-sm font-bold text-black"
        >
          محصول جدید
        </Link>
      </div>

      <form
        className="grid gap-3 md:grid-cols-2"
        onSubmit={(event) => {
          event.preventDefault();
          setPage(1);
        }}
      >
        <input
          value={q}
          onChange={(event) => {
            setPage(1);
            setQ(event.target.value);
          }}
          placeholder="جستجو در عنوان، اسلاگ یا شناسه"
          className="rounded-2xl border border-border bg-input-bg px-4 py-3 outline-none focus:border-cyan-500"
          aria-label="جستجو"
        />
        <AdminSelect
          value={status}
          onChange={(next) => {
            setPage(1);
            setStatus(next);
          }}
          ariaLabel="وضعیت"
          options={[
            { value: "all", label: "همه وضعیت‌ها" },
            { value: "published", label: "منتشر شده" },
            { value: "draft", label: "پیش‌نویس" },
            { value: "archived", label: "بایگانی" },
          ]}
        />
      </form>

      {notice ? <p className="rounded-2xl border border-cyan-500/40 bg-cyan-500/10 px-4 py-3 text-sm">{notice}</p> : null}
      {error ? <p className="rounded-2xl border border-red-500/40 bg-red-500/10 px-4 py-3 text-sm text-red-300">{error}</p> : null}

      {loading ? <p className="text-muted">در حال دریافت محصولات...</p> : null}
      {!loading && items.length === 0 ? (
        <p className="rounded-3xl border border-border bg-surface p-10 text-center text-muted">محصولی پیدا نشد.</p>
      ) : null}

      <div className="grid gap-4">
        {items.map((product) => {
          const image = albumCdHeroThumb(product);
          return (
            <article
              key={product.id}
              className="grid grid-cols-1 items-center gap-4 rounded-3xl border border-border bg-surface p-4 md:grid-cols-[5rem_minmax(0,1fr)_10rem_11rem]"
            >
              <div className="relative h-20 w-20 overflow-hidden rounded-2xl bg-background">
                {image ? (
                  <Image src={image} alt={product.alt || product.title} fill sizes="80px" className="object-contain" />
                ) : null}
              </div>
              <div className="min-w-0">
                <h2 className="font-bold">{product.title}</h2>
                <p className="truncate text-xs text-muted">
                  {product.slug} · {product.id}
                  {product.price > 0 ? ` · ${formatToman(product.price)}` : ""}
                </p>
              </div>
              <AdminSelect
                value={product.status}
                onChange={(next) => void changeStatus(product, next as AlbumCdStatus)}
                ariaLabel={`وضعیت ${product.title}`}
                className="px-3 py-2"
                options={(Object.keys(STATUS_LABEL) as AlbumCdStatus[]).map((key) => ({
                  value: key,
                  label: STATUS_LABEL[key],
                }))}
              />
              <div className="grid grid-cols-2 gap-2">
                <Link
                  href={`/admin/original_album_cd/${product.id}`}
                  className="rounded-2xl border border-border px-3 py-2 text-center text-sm"
                >
                  ویرایش
                </Link>
                {product.status !== "archived" ? (
                  <button
                    type="button"
                    onClick={() => void changeStatus(product, "archived")}
                    className="rounded-2xl border border-border px-3 py-2 text-sm"
                  >
                    بایگانی
                  </button>
                ) : (
                  <span />
                )}
              </div>
            </article>
          );
        })}
      </div>

      {pageCount > 1 ? (
        <div className="flex items-center justify-between">
          <button
            type="button"
            disabled={page <= 1}
            onClick={() => setPage((current) => current - 1)}
            className="rounded-xl border border-border px-3 py-2 text-sm disabled:opacity-40"
          >
            قبلی
          </button>
          <span className="text-sm text-muted">
            {page} / {pageCount}
          </span>
          <button
            type="button"
            disabled={page >= pageCount}
            onClick={() => setPage((current) => current + 1)}
            className="rounded-xl border border-border px-3 py-2 text-sm disabled:opacity-40"
          >
            بعدی
          </button>
        </div>
      ) : null}
    </div>
  );
}

"use client";

import Image from "next/image";
import { useRouter } from "next/navigation";
import { useState } from "react";

import AdminSelect from "@/app/components/admin/AdminSelect";
import { adminJson } from "@/app/components/admin/AdminShell";
import {
  albumCdHeroImage,
  slugifyAlbumCd,
  type AlbumCdProduct,
  type AlbumCdStatus,
  type AlbumCdWriteInput,
} from "@/lib/original-album-cd/schema";

const inputClass =
  "w-full rounded-2xl border border-border bg-input-bg px-4 py-3 outline-none focus:border-cyan-500";

function emptyProduct(): AlbumCdWriteInput {
  return {
    title: "",
    slug: "",
    shortDescription: "",
    description: "",
    price: 0,
    sampleImagePath: "",
    sampleThumbPath: "",
    originalImagePath: "",
    originalThumbPath: "",
    gallery: [],
    alt: "",
    seoTitle: "",
    seoDescription: "",
    status: "draft",
    sortOrder: 0,
  };
}

function fromProduct(product: AlbumCdProduct): AlbumCdWriteInput {
  return {
    title: product.title,
    slug: product.slug,
    shortDescription: product.shortDescription,
    description: product.description,
    price: product.price,
    sampleImagePath: product.sampleImagePath,
    sampleThumbPath: product.sampleThumbPath,
    originalImagePath: product.originalImagePath,
    originalThumbPath: product.originalThumbPath,
    gallery: product.gallery,
    alt: product.alt,
    seoTitle: product.seoTitle,
    seoDescription: product.seoDescription,
    status: product.status,
    sortOrder: product.sortOrder,
  };
}

async function uploadImage(file: File): Promise<{ src: string; thumbSrc: string }> {
  const form = new FormData();
  form.set("file", file);
  const response = await fetch("/api/admin/original-album-cd/media", {
    method: "POST",
    credentials: "include",
    body: form,
  });
  const body = (await response.json().catch(() => ({}))) as { src?: string; thumbSrc?: string; error?: string };
  if (!response.ok || !body.src || !body.thumbSrc) {
    throw new Error(body.error || "آپلود تصویر انجام نشد");
  }
  return { src: body.src, thumbSrc: body.thumbSrc };
}

export default function AlbumCdEditorForm({ product }: { product?: AlbumCdProduct }) {
  const router = useRouter();
  const [form, setForm] = useState<AlbumCdWriteInput>(product ? fromProduct(product) : emptyProduct());
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState("");

  function patch(next: Partial<AlbumCdWriteInput>) {
    setForm((current) => ({ ...current, ...next }));
  }

  async function onUpload(kind: "sample" | "original", file: File | undefined) {
    if (!file) return;
    setError("");
    setUploading(kind);
    try {
      const uploaded = await uploadImage(file);
      if (kind === "sample") {
        patch({ sampleImagePath: uploaded.src, sampleThumbPath: uploaded.thumbSrc });
      } else {
        patch({ originalImagePath: uploaded.src, originalThumbPath: uploaded.thumbSrc });
      }
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "آپلود تصویر انجام نشد");
    } finally {
      setUploading("");
    }
  }

  async function onSubmit(event: React.FormEvent) {
    event.preventDefault();
    setSaving(true);
    setError("");
    setNotice("");
    const payload: AlbumCdWriteInput = {
      ...form,
      slug: slugifyAlbumCd(form.slug) || slugifyAlbumCd(form.title) || `album-${Date.now().toString(36)}`,
      alt: form.alt.trim() || form.title,
    };
    try {
      if (product) {
        await adminJson(`/api/admin/original-album-cd/${product.id}`, {
          method: "PATCH",
          body: JSON.stringify(payload),
        });
        setNotice("محصول ذخیره شد.");
        router.refresh();
      } else {
        const created = await adminJson<{ product: AlbumCdProduct }>("/api/admin/original-album-cd", {
          method: "POST",
          body: JSON.stringify(payload),
        });
        router.push(`/admin/original_album_cd/${created.product.id}`);
      }
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "ذخیره انجام نشد");
    } finally {
      setSaving(false);
    }
  }

  const preview = form.sampleImagePath || form.originalImagePath;

  return (
    <form onSubmit={(event) => void onSubmit(event)} className="grid gap-6 lg:grid-cols-[280px_minmax(0,1fr)]">
      <aside className="rounded-3xl border border-border bg-surface p-4">
        <div className="relative flex h-64 items-center justify-center overflow-hidden rounded-2xl bg-background">
          {preview ? (
            <Image src={preview} alt={form.alt || form.title || "محصول"} fill sizes="280px" className="object-contain p-3" />
          ) : (
            <p className="text-sm text-muted">تصویری انتخاب نشده</p>
          )}
        </div>
        <p className="mt-3 truncate text-sm font-semibold">{form.title.trim() || "بدون عنوان"}</p>
      </aside>

      <div className="grid gap-5">
        {notice ? <p className="rounded-2xl border border-cyan-500/40 bg-cyan-500/10 px-4 py-3 text-sm">{notice}</p> : null}
        {error ? <p className="rounded-2xl border border-red-500/40 bg-red-500/10 px-4 py-3 text-sm text-red-300">{error}</p> : null}

        <label className="text-sm">
          عنوان
          <input
            value={form.title}
            onChange={(event) => patch({ title: event.target.value })}
            className={`${inputClass} mt-1`}
            required
          />
        </label>
        <label className="text-sm">
          اسلاگ
          <input
            value={form.slug}
            onChange={(event) => patch({ slug: event.target.value })}
            className={`${inputClass} mt-1`}
            placeholder="night-album"
          />
        </label>
        <label className="text-sm">
          توضیح کوتاه
          <input
            value={form.shortDescription}
            onChange={(event) => patch({ shortDescription: event.target.value })}
            className={`${inputClass} mt-1`}
          />
        </label>
        <label className="text-sm">
          توضیح کامل
          <textarea
            value={form.description}
            onChange={(event) => patch({ description: event.target.value })}
            rows={5}
            className={`${inputClass} mt-1`}
          />
        </label>
        <label className="text-sm">
          قیمت (تومان)
          <input
            type="number"
            min={0}
            value={form.price}
            onChange={(event) => patch({ price: Number(event.target.value) || 0 })}
            className={`${inputClass} mt-1`}
          />
        </label>
        <div className="grid gap-4 md:grid-cols-2">
          <label className="text-sm">
            تصویر نمونه
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp"
              className={`${inputClass} mt-1`}
              disabled={Boolean(uploading)}
              onChange={(event) => void onUpload("sample", event.target.files?.[0])}
            />
            {form.sampleImagePath ? <p className="mt-1 truncate text-xs text-muted">{form.sampleImagePath}</p> : null}
          </label>
          <label className="text-sm">
            تصویر اصل
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp"
              className={`${inputClass} mt-1`}
              disabled={Boolean(uploading)}
              onChange={(event) => void onUpload("original", event.target.files?.[0])}
            />
            {form.originalImagePath ? <p className="mt-1 truncate text-xs text-muted">{form.originalImagePath}</p> : null}
          </label>
        </div>
        <label className="text-sm">
          متن جایگزین تصویر
          <input value={form.alt} onChange={(event) => patch({ alt: event.target.value })} className={`${inputClass} mt-1`} />
        </label>
        <label className="text-sm">
          عنوان سئو
          <input
            value={form.seoTitle}
            onChange={(event) => patch({ seoTitle: event.target.value })}
            className={`${inputClass} mt-1`}
          />
        </label>
        <label className="text-sm">
          توضیح سئو
          <textarea
            value={form.seoDescription}
            onChange={(event) => patch({ seoDescription: event.target.value })}
            rows={3}
            className={`${inputClass} mt-1`}
          />
        </label>
        <div className="grid gap-4 md:grid-cols-2">
          <label className="text-sm">
            وضعیت
            <div className="mt-1">
              <AdminSelect
                value={form.status}
                onChange={(next) => patch({ status: next as AlbumCdStatus })}
                ariaLabel="وضعیت"
                options={[
                  { value: "draft", label: "پیش‌نویس" },
                  { value: "published", label: "منتشر شده" },
                  { value: "archived", label: "بایگانی" },
                ]}
              />
            </div>
          </label>
          <label className="text-sm">
            ترتیب
            <input
              type="number"
              min={0}
              value={form.sortOrder}
              onChange={(event) => patch({ sortOrder: Number(event.target.value) || 0 })}
              className={`${inputClass} mt-1`}
            />
          </label>
        </div>
        <button
          type="submit"
          disabled={saving || Boolean(uploading)}
          className="rounded-2xl bg-cyan-500 px-5 py-3 text-sm font-bold text-black disabled:opacity-50"
        >
          {saving ? "در حال ذخیره..." : "ذخیره"}
        </button>
      </div>
    </form>
  );
}

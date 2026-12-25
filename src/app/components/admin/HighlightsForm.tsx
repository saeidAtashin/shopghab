"use client";

import { useRef, useState, type FormEvent } from "react";

import { adminJson } from "@/app/components/admin/AdminShell";
import HighlightCover from "@/app/components/home/HighlightCover";
import type { HighlightAdminChoices } from "@/lib/highlights/links";
import {
  createHighlightId,
  createSlideId,
  HIGHLIGHT_SHAPES,
  type Highlight,
  type HighlightDocument,
  type HighlightLink,
  type HighlightSlide,
} from "@/lib/highlights/schema";

const SLIDE_KINDS = [
  { kind: "image", label: "عکس" },
  { kind: "video", label: "ویدیو" },
  { kind: "banner", label: "بنر" },
] as const;

export default function HighlightsForm({
  initial,
  choices,
}: {
  initial: HighlightDocument;
  choices: HighlightAdminChoices;
}) {
  const [draft, setDraft] = useState(initial);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState("");
  const coverInput = useRef<HTMLInputElement>(null);

  async function save(event: FormEvent) {
    event.preventDefault();
    const problem = validateDraft(draft);
    setError(problem ?? "");
    setNotice("");
    if (problem) return;
    setSaving(true);
    try {
      const saved = await adminJson<HighlightDocument>("/api/admin/highlights", {
        method: "PUT",
        body: JSON.stringify(draft),
      });
      setDraft(saved);
      setNotice("هایلایت‌ها ذخیره شد.");
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "ذخیره انجام نشد");
    } finally {
      setSaving(false);
    }
  }

  async function addHighlight(file: File) {
    setError("");
    setUploading("cover-new");
    try {
      const coverSrc = await uploadMedia(file, "cover");
      setDraft((current) => ({
        highlights: [
          ...current.highlights,
          { id: createHighlightId(), title: "هایلایت", coverSrc, shape: "circle", enabled: true, slides: [] },
        ],
      }));
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "آپلود کاور انجام نشد");
    } finally {
      setUploading("");
    }
  }

  function updateHighlight(id: string, patch: Partial<Highlight>) {
    setDraft((current) => ({
      highlights: current.highlights.map((item) => (item.id === id ? { ...item, ...patch } : item)),
    }));
  }

  function moveHighlight(index: number, direction: -1 | 1) {
    setDraft((current) => ({ highlights: move(current.highlights, index, direction) }));
  }

  async function replaceCover(highlight: Highlight, file: File) {
    setUploading(`${highlight.id}-cover`);
    setError("");
    try {
      const coverSrc = await uploadMedia(file, "cover");
      updateHighlight(highlight.id, { coverSrc });
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "آپلود کاور انجام نشد");
    } finally {
      setUploading("");
    }
  }

  async function addSlide(highlight: Highlight, kind: HighlightSlide["kind"], file: File) {
    setUploading(`${highlight.id}-${kind}`);
    setError("");
    try {
      const src = await uploadMedia(file, kind);
      const slide: HighlightSlide =
        kind === "video"
          ? { id: createSlideId(), kind, src, link: { type: "none" } }
          : { id: createSlideId(), kind, src, link: { type: "none" } };
      updateHighlight(highlight.id, { slides: [...highlight.slides, slide] });
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "آپلود اسلاید انجام نشد");
    } finally {
      setUploading("");
    }
  }

  function updateSlide(highlightId: string, slideId: string, patch: Partial<HighlightSlide>) {
    setDraft((current) => ({
      highlights: current.highlights.map((item) => {
        if (item.id !== highlightId) return item;
        return {
          ...item,
          slides: item.slides.map((slide) => {
            if (slide.id !== slideId) return slide;
            return { ...slide, ...patch } as HighlightSlide;
          }),
        };
      }),
    }));
  }

  const groups = [...new Set(choices.pages.map((page) => page.group))];

  return (
    <form onSubmit={save} className="space-y-6">
      <div className="flex flex-wrap items-center gap-3">
        <button
          type="button"
          className="rounded-full bg-cyan-500 px-4 py-2 text-sm font-bold text-black disabled:opacity-60"
          disabled={Boolean(uploading)}
          onClick={() => coverInput.current?.click()}
        >
          {uploading === "cover-new" ? "در حال آپلود کاور..." : "هایلایت جدید"}
        </button>
        <input
          ref={coverInput}
          type="file"
          accept="image/*"
          className="sr-only"
          onChange={(event) => {
            const file = event.target.files?.[0];
            event.target.value = "";
            if (file) void addHighlight(file);
          }}
        />
        <button
          type="submit"
          disabled={saving || Boolean(uploading)}
          className="rounded-full border border-cyan-500/60 px-4 py-2 text-sm font-bold text-cyan-300 disabled:opacity-60"
        >
          {saving ? "در حال ذخیره..." : "ذخیره ترتیب و لینک طرح یا صفحه"}
        </button>
      </div>
      {error ? <p className="text-sm text-red-400">{error}</p> : null}
      {notice ? <p className="text-sm text-cyan-300">{notice}</p> : null}

      {draft.highlights.length === 0 ? (
        <p className="text-muted">
          هنوز هایلایتی نیست. برای جنس قاب، ویدیو قاب یا کیفیت قاب با یک عکس کاور شروع کنید، بعد اسلاید عکس یا ویدیو
          بگذارید و در صورت نیاز به طرح موبایل یا صفحه لینک بدهید.
        </p>
      ) : (
        <ol className="space-y-5">
          {draft.highlights.map((highlight, index) => (
            <li key={highlight.id} className="rounded-3xl border border-border bg-white/[0.03] p-4">
              <div className="flex flex-wrap items-start gap-4">
                <HighlightCover src={highlight.coverSrc} shape={highlight.shape} size="admin" />
                <div className="min-w-0 flex-1 space-y-3">
                  <label className="block text-sm">
                    <span className="mb-1 block text-muted">عنوان</span>
                    <input
                      value={highlight.title}
                      maxLength={24}
                      onChange={(event) => updateHighlight(highlight.id, { title: event.target.value })}
                      className="w-full rounded-2xl border border-border bg-transparent px-3 py-2"
                    />
                  </label>
                  <label className="block text-sm">
                    <span className="mb-1 block text-muted">شکل</span>
                    <select
                      value={highlight.shape}
                      onChange={(event) =>
                        updateHighlight(highlight.id, { shape: event.target.value as Highlight["shape"] })
                      }
                      className="w-full rounded-2xl border border-border bg-[#050816] px-3 py-2"
                    >
                      {HIGHLIGHT_SHAPES.map((shape) => (
                        <option key={shape.id} value={shape.id}>
                          {shape.label}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label className="flex items-center gap-2 text-sm">
                    <input
                      type="checkbox"
                      checked={highlight.enabled}
                      onChange={(event) => updateHighlight(highlight.id, { enabled: event.target.checked })}
                    />
                    نمایش در صفحهٔ اصلی
                  </label>
                  <div className="flex flex-wrap gap-2">
                    <label className="rounded-full border border-border px-3 py-1.5 text-xs font-semibold">
                      تعویض کاور
                      <input
                        type="file"
                        accept="image/*"
                        className="sr-only"
                        onChange={(event) => {
                          const file = event.target.files?.[0];
                          event.target.value = "";
                          if (file) void replaceCover(highlight, file);
                        }}
                      />
                    </label>
                    {SLIDE_KINDS.map((item) => (
                      <label key={item.kind} className="rounded-full border border-border px-3 py-1.5 text-xs font-semibold">
                        {uploading === `${highlight.id}-${item.kind}` ? "در حال آپلود..." : `افزودن ${item.label}`}
                        <input
                          type="file"
                          accept={item.kind === "video" ? "video/mp4,video/webm" : "image/*"}
                          className="sr-only"
                          disabled={Boolean(uploading)}
                          onChange={(event) => {
                            const file = event.target.files?.[0];
                            event.target.value = "";
                            if (file) void addSlide(highlight, item.kind, file);
                          }}
                        />
                      </label>
                    ))}
                  </div>
                </div>
                <div className="flex gap-2">
                  <button type="button" className="rounded-full border border-border px-3 py-1 text-xs" onClick={() => moveHighlight(index, -1)} disabled={index === 0}>
                    بالا
                  </button>
                  <button
                    type="button"
                    className="rounded-full border border-border px-3 py-1 text-xs"
                    onClick={() => moveHighlight(index, 1)}
                    disabled={index === draft.highlights.length - 1}
                  >
                    پایین
                  </button>
                  <button
                    type="button"
                    className="rounded-full border border-red-500/40 px-3 py-1 text-xs text-red-300"
                    onClick={() =>
                      setDraft((current) => ({
                        highlights: current.highlights.filter((item) => item.id !== highlight.id),
                      }))
                    }
                  >
                    حذف
                  </button>
                </div>
              </div>

              {highlight.slides.length === 0 ? (
                <p className="mt-4 text-sm text-muted">اسلایدی ندارد و در فروشگاه دیده نمی‌شود.</p>
              ) : (
                <ol className="mt-4 space-y-3">
                  {highlight.slides.map((slide, slideIndex) => (
                    <li key={slide.id} className="rounded-2xl border border-border p-3">
                      <div className="flex flex-wrap gap-3">
                        <SlidePreview slide={slide} poster={highlight.coverSrc} />
                        <div className="min-w-0 flex-1 space-y-2">
                          <p className="text-xs text-muted">
                            {slide.kind === "image" ? "عکس" : slide.kind === "video" ? "ویدیو" : "بنر"}
                          </p>
                          <SlideLinkFields
                            slide={slide}
                            choices={choices}
                            groups={groups}
                            onChange={(link, ctaLabel) => updateSlide(highlight.id, slide.id, { link, ctaLabel })}
                          />
                        </div>
                        <div className="flex gap-2">
                          <button
                            type="button"
                            className="rounded-full border border-border px-3 py-1 text-xs"
                            disabled={slideIndex === 0}
                            onClick={() =>
                              updateHighlight(highlight.id, { slides: move(highlight.slides, slideIndex, -1) })
                            }
                          >
                            قبل
                          </button>
                          <button
                            type="button"
                            className="rounded-full border border-border px-3 py-1 text-xs"
                            disabled={slideIndex === highlight.slides.length - 1}
                            onClick={() =>
                              updateHighlight(highlight.id, { slides: move(highlight.slides, slideIndex, 1) })
                            }
                          >
                            بعد
                          </button>
                          <button
                            type="button"
                            className="rounded-full border border-red-500/40 px-3 py-1 text-xs text-red-300"
                            onClick={() =>
                              updateHighlight(highlight.id, {
                                slides: highlight.slides.filter((item) => item.id !== slide.id),
                              })
                            }
                          >
                            حذف
                          </button>
                        </div>
                      </div>
                    </li>
                  ))}
                </ol>
              )}
            </li>
          ))}
        </ol>
      )}
    </form>
  );
}

function SlidePreview({ slide, poster }: { slide: HighlightSlide; poster: string }) {
  if (slide.kind === "video") {
    return <video src={slide.src} poster={poster} className="h-24 w-16 rounded-xl bg-black object-cover" muted />;
  }
  return (
    <img
      src={slide.src}
      alt=""
      className={`h-24 w-16 rounded-xl bg-black ${slide.kind === "banner" ? "object-contain" : "object-cover"}`}
    />
  );
}

function SlideLinkFields({
  slide,
  choices,
  groups,
  onChange,
}: {
  slide: HighlightSlide;
  choices: HighlightAdminChoices;
  groups: string[];
  onChange: (link: HighlightLink, ctaLabel: string) => void;
}) {
  const [query, setQuery] = useState("");
  const ctaLabel = slide.ctaLabel ?? "";
  const designs = choices.designs.filter((design) => {
    const needle = query.trim();
    if (!needle) return true;
    return design.title.includes(needle) || design.slug.includes(needle);
  });
  const shown = designs.slice(0, 40);
  if (slide.link.type === "design") {
    const designId = slide.link.designId;
    const selected = choices.designs.find((design) => design.id === designId);
    if (selected && !shown.some((design) => design.id === selected.id)) shown.unshift(selected);
  }

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap gap-3 text-sm">
        {(
          [
            ["none", "بدون لینک"],
            ["design", "طرح موبایل"],
            ["page", "صفحه"],
          ] as const
        ).map(([type, label]) => (
          <label key={type} className="flex items-center gap-1">
            <input
              type="radio"
              name={`${slide.id}-link`}
              checked={slide.link.type === type}
              onChange={() => {
                if (type === "none") onChange({ type: "none" }, ctaLabel);
                if (type === "design") onChange({ type: "design", designId: choices.designs[0]?.id ?? "" }, ctaLabel);
                if (type === "page") onChange({ type: "page", href: choices.pages[0]?.href ?? "/" }, ctaLabel);
              }}
            />
            {label}
          </label>
        ))}
      </div>
      {slide.link.type === "design" ? (
        <div className="space-y-2">
          <p className="text-xs text-muted">از لیست طرح‌های موبایل منتشرشده انتخاب کنید.</p>
          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="جستجو در لیست طرح‌های موبایل"
            className="w-full rounded-2xl border border-border bg-transparent px-3 py-2 text-sm"
          />
          <select
            value={slide.link.designId}
            onChange={(event) => onChange({ type: "design", designId: event.target.value }, ctaLabel)}
            className="w-full rounded-2xl border border-border bg-[#050816] px-3 py-2 text-sm"
            aria-label="لیست طرح‌های موبایل"
          >
            {shown.map((design) => (
              <option key={design.id} value={design.id}>
                {design.title}
              </option>
            ))}
          </select>
        </div>
      ) : null}
      {slide.link.type === "page" ? (
        <select
          value={slide.link.href}
          onChange={(event) => onChange({ type: "page", href: event.target.value }, ctaLabel)}
          className="w-full rounded-2xl border border-border bg-[#050816] px-3 py-2 text-sm"
        >
          {groups.map((group) => (
            <optgroup key={group} label={group}>
              {choices.pages
                .filter((page) => page.group === group)
                .map((page) => (
                  <option key={page.href} value={page.href}>
                    {page.label}
                  </option>
                ))}
            </optgroup>
          ))}
        </select>
      ) : null}
      {slide.link.type !== "none" ? (
        <label className="block text-sm">
          <span className="mb-1 block text-muted">متن دکمه</span>
          <input
            value={ctaLabel}
            maxLength={40}
            placeholder="مشاهده"
            onChange={(event) => onChange(slide.link, event.target.value)}
            className="w-full rounded-2xl border border-border bg-transparent px-3 py-2"
          />
        </label>
      ) : null}
    </div>
  );
}

async function uploadMedia(file: File, kind: "cover" | "image" | "banner" | "video"): Promise<string> {
  const body = new FormData();
  body.set("kind", kind);
  body.set("file", file);
  const response = await fetch("/api/admin/highlights/media", {
    method: "POST",
    body,
    credentials: "include",
  });
  const payload = (await response.json().catch(() => ({}))) as { src?: string; error?: string };
  if (!response.ok || !payload.src) throw new Error(payload.error || "آپلود انجام نشد");
  return payload.src;
}

function validateDraft(draft: HighlightDocument): string | null {
  for (const highlight of draft.highlights) {
    if (!highlight.title.trim()) return "عنوان هایلایت لازم است";
    for (const slide of highlight.slides) {
      if (slide.link.type === "design" && !slide.link.designId) return "طرح موبایل اسلاید را از لیست انتخاب کنید";
      if (slide.link.type === "page" && !slide.link.href) return "صفحه اسلاید را انتخاب کنید";
    }
  }
  return null;
}

function move<T>(items: T[], index: number, direction: -1 | 1): T[] {
  const next = index + direction;
  if (next < 0 || next >= items.length) return items;
  const copy = [...items];
  const [item] = copy.splice(index, 1);
  if (!item) return items;
  copy.splice(next, 0, item);
  return copy;
}

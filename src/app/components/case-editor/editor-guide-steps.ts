import type { EditorTab } from "@/app/components/case-editor/EditorPageClient";
import type { DesignLayer } from "@/lib/design/types";

export type EditorGuidePrepare =
  | { action: "panel"; tab: EditorTab }
  | { action: "tab"; tab: EditorTab }
  | { action: "lock" }
  | { action: "surface" };

export type EditorGuideStep =
  | { kind: "modal"; id: string; title: string; body: string }
  | {
      kind: "spotlight";
      id: string;
      target: string;
      title: string;
      body: string;
      interactive?: boolean;
      prepare: EditorGuidePrepare;
    };

function isGuideImage(layer: DesignLayer): layer is DesignLayer & { type: "image"; isSticker?: boolean } {
  return layer.type === "image" && layer.visible !== false;
}

export function hasBaseDesign(layers: DesignLayer[]): boolean {
  return layers.some((layer) => isGuideImage(layer) && layer.isSticker !== true);
}

export function findGuideLockLayer(layers: DesignLayer[]): DesignLayer | null {
  const images = layers.filter(isGuideImage);
  return images.find((layer) => layer.isSticker !== true) ?? images[0] ?? null;
}

export function buildEditorGuideSteps(hasDesign: boolean): EditorGuideStep[] {
  const steps: EditorGuideStep[] = [
    {
      kind: "modal",
      id: "welcome",
      title: "به ویرایشگر قاب خوش آمدید",
      body: "این راهنما ابزارهای طراحی را معرفی می‌کند. با «بعدی» پیش بروید یا هر وقت خواستید «رد کردن» بزنید.",
    },
  ];

  if (!hasDesign) {
    steps.push({
      kind: "spotlight",
      id: "design",
      target: "editor-panel",
      interactive: true,
      prepare: { action: "panel", tab: "stickers" },
      title: "طرح",
      body: "یک طرح را انتخاب کنید تا روی قاب اعمال شود. هر وقت اعمال شد، «بعدی» را بزنید.",
    });
  }

  steps.push(
    {
      kind: "spotlight",
      id: "lock",
      target: "layer-lock",
      prepare: { action: "lock" },
      title: "قفل طرح",
      body: "طرح قفل است و جابه‌جا نمی‌شود. برای جابه‌جایی، قفل را باز کنید.",
    },
    {
      kind: "spotlight",
      id: "text",
      target: "editor-panel",
      interactive: true,
      prepare: { action: "panel", tab: "text" },
      title: "متن",
      body: "اگر خواستید متن را انتخاب و اضافه کنید. بدون متن هم می‌توانید بروید مرحلهٔ بعد.",
    },
    {
      kind: "spotlight",
      id: "upload",
      target: "editor-panel",
      interactive: true,
      prepare: { action: "panel", tab: "upload" },
      title: "تصویر",
      body: "اینجا می‌توانید عکس خود را اضافه کنید. اگر فعلاً عکسی ندارید، «بعدی» را بزنید.",
    },
    {
      kind: "spotlight",
      id: "canvas",
      target: "canvas",
      prepare: { action: "surface" },
      title: "پیش‌نمایش قاب",
      body: "اینجا طرح روی قاب را می‌بینید. لایه‌ها را لمس یا کلیک کنید تا انتخاب شوند.",
    },
    {
      kind: "spotlight",
      id: "layers",
      target: "tab-layers",
      prepare: { action: "tab", tab: "layers" },
      title: "لایه‌ها",
      body: "ترتیب، مخفی‌کردن، کپی و حذف لایه‌های طراحی.",
    },
    {
      kind: "spotlight",
      id: "design-for-you",
      target: "tab-design-for-you",
      prepare: { action: "tab", tab: "design-for-you" },
      title: "طراحی برای شما",
      body: "درخواست طراحی اختصاصی از تیم ما.",
    },
    {
      kind: "spotlight",
      id: "description",
      target: "tab-description",
      prepare: { action: "tab", tab: "description" },
      title: "توضیحات",
      body: "یادداشت برای سفارش — توضیحات اضافه برای تیم تولید.",
    },
    {
      kind: "spotlight",
      id: "toolbar",
      target: "toolbar",
      prepare: { action: "surface" },
      title: "ابزارهای بالا",
      body: "خروج، بازگشت، پیش‌نمایش و ذخیره طراحی.",
    },
    {
      kind: "spotlight",
      id: "buy",
      target: "buy",
      prepare: { action: "surface" },
      title: "خرید",
      body: "افزودن به سبد خرید و ثبت سفارش قاب.",
    },
    {
      kind: "modal",
      id: "done",
      title: "آماده‌اید!",
      body: "هر وقت خواستید از دکمه «راهنما» در نوار ابزار دوباره این راهنما را ببینید.",
    },
  );

  return steps;
}

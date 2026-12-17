import { APPLE_PHONE_MODELS } from "./apple/models";
import { GENERIC_CUSTOM_MODEL, OTHER_BRAND } from "./generic-model";
import { HUAWEI_PHONE_MODELS } from "./huawei/models";
import { SAMSUNG_PHONE_MODELS } from "./samsung/models";
import { XIAOMI_PHONE_MODELS } from "./xiaomi/models";
import type { CaseType, PhoneBrand, PhoneModel } from "./types";

export const PHONE_BRANDS: PhoneBrand[] = [
  {
    slug: "apple",
    name: "اپل",
    nameEn: "Apple",
    logo: "/cases/brands/apple.svg",
  },
  {
    slug: "samsung",
    name: "سامسونگ",
    nameEn: "Samsung",
    logo: "/cases/brands/samsung.svg",
  },
  {
    slug: "xiaomi",
    name: "شیائومی",
    nameEn: "Xiaomi",
    logo: "/cases/brands/xiaomi.svg",
  },
  {
    slug: "huawei",
    name: "هواوی",
    nameEn: "Huawei",
    logo: "/cases/brands/huawei.svg",
  },
  OTHER_BRAND,
];

export const PHONE_MODELS: PhoneModel[] = [
  ...APPLE_PHONE_MODELS,
  ...SAMSUNG_PHONE_MODELS,
  ...XIAOMI_PHONE_MODELS,
  ...HUAWEI_PHONE_MODELS,
  GENERIC_CUSTOM_MODEL,
];

export const SELECTABLE_CASE_TYPE_SLUG = "matte";

export const CASE_LIST_PRICE = 1_550_000;
export const CASE_SALE_PRICE = 1_300_000;
export const SAMSUNG_SALE_DISCOUNT = 100_000;

export function caseQuote(brandSlug?: string): { listPrice: number; salePrice: number } {
  const salePrice =
    brandSlug === "samsung" ? CASE_SALE_PRICE - SAMSUNG_SALE_DISCOUNT : CASE_SALE_PRICE;
  return { listPrice: CASE_LIST_PRICE, salePrice };
}

export function isCaseTypeSelectable(slug: string): boolean {
  return slug === SELECTABLE_CASE_TYPE_SLUG;
}

export function buildCustomDesignPath(brandSlug: string, modelSlug: string): string {
  return `/design/${brandSlug}/${modelSlug}/${SELECTABLE_CASE_TYPE_SLUG}`;
}

export const CASE_TYPES: CaseType[] = [
  {
    slug: SELECTABLE_CASE_TYPE_SLUG,
    name: "قاب دو بعدی دورژله‌ای",
    description: "قاب دو بعدی با دور ژله‌ای؛ جنس قاب ثابت است و انتخاب دیگری ندارد.",
    price: CASE_SALE_PRICE,
    customizationFee: 0,
    color: "#2a2a2e",
    material: "matte",
  },
];

export function getBrandBySlug(slug: string): PhoneBrand | undefined {
  return PHONE_BRANDS.find((b) => b.slug === slug);
}

export function getModelsByBrand(brandSlug: string): PhoneModel[] {
  return PHONE_MODELS.filter((m) => m.brandSlug === brandSlug);
}

export function getModelsByBrandAndSeries(brandSlug: string, seriesSlug?: string): PhoneModel[] {
  const models = getModelsByBrand(brandSlug);
  if (!seriesSlug) return models;
  return models.filter((m) => m.seriesSlug === seriesSlug);
}

export function getModelBySlug(brandSlug: string, modelSlug: string): PhoneModel | undefined {
  return PHONE_MODELS.find(
    (m) => m.brandSlug === brandSlug && m.slug === modelSlug,
  );
}

export function getCaseTypeBySlug(slug: string): CaseType | undefined {
  return CASE_TYPES.find((c) => c.slug === slug);
}

export function getCaseTotalPrice(caseType: CaseType, customized: boolean): number {
  return caseType.price + (customized ? caseType.customizationFee : 0);
}

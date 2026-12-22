import { GLASSBACK_CASE_BACKS } from "../glassback/case-backs.generated";
import { buildPhoneModel } from "../phone-back";
import type { PhoneModel } from "../types";
import { APPROX_CASE_BACKS } from "./approx-case-backs";
import { getChassisTemplate, resolveChassisTemplate } from "./chassis-templates";

function samsungModel(
  slug: string,
  seriesSlug: string,
  name: string,
  nameEn: string,
  widthMm: number,
  heightMm: number,
  templateSlug: string,
  baseCanvasWidth?: number,
): PhoneModel {
  const measured = GLASSBACK_CASE_BACKS[slug];
  const approx = APPROX_CASE_BACKS[slug];
  return buildPhoneModel({
    slug,
    brandSlug: "samsung",
    seriesSlug,
    name,
    nameEn,
    widthMm,
    heightMm,
    back:
      measured ??
      approx ??
      resolveChassisTemplate(getChassisTemplate(templateSlug), widthMm, heightMm),
    baseCanvasWidth,
  });
}

export const SAMSUNG_PHONE_MODELS: PhoneModel[] = [
  samsungModel("galaxy-s25-ultra", "galaxy-s", "گلکسی S25 Ultra", "Galaxy S25 Ultra", 77.6, 162.8, "galaxy-s-ultra-isolated", 290),
  samsungModel("galaxy-s25-plus", "galaxy-s", "گلکسی S25 Plus", "Galaxy S25 Plus", 75.8, 158.4, "galaxy-s-base-vertical"),
  samsungModel("galaxy-s25", "galaxy-s", "گلکسی S25", "Galaxy S25", 70.5, 146.9, "galaxy-s-base-vertical"),
  samsungModel("galaxy-s25-fe", "galaxy-s", "گلکسی S25 FE", "Galaxy S25 FE", 76.7, 161.9, "galaxy-s-base-vertical"),
  samsungModel("galaxy-s24-ultra", "galaxy-s", "گلکسی S24 Ultra", "Galaxy S24 Ultra", 79.0, 162.3, "galaxy-s-ultra-isolated", 290),
  samsungModel("galaxy-s24-plus", "galaxy-s", "گلکسی S24 Plus", "Galaxy S24 Plus", 75.9, 158.5, "galaxy-s-plus-vertical"),
  samsungModel("galaxy-s24", "galaxy-s", "گلکسی S24", "Galaxy S24", 70.6, 147.0, "galaxy-s-base-vertical"),
  samsungModel("galaxy-s24-fe", "galaxy-s", "گلکسی S24 FE", "Galaxy S24 FE", 77.3, 162.0, "galaxy-s-plus-vertical"),
  samsungModel("galaxy-s23-ultra", "galaxy-s", "گلکسی S23 Ultra", "Galaxy S23 Ultra", 78.1, 163.4, "galaxy-s-ultra-isolated", 290),
  samsungModel("galaxy-s23-plus", "galaxy-s", "گلکسی S23 Plus", "Galaxy S23 Plus", 76.2, 157.8, "galaxy-s-plus-vertical"),
  samsungModel("galaxy-s23", "galaxy-s", "گلکسی S23", "Galaxy S23", 70.9, 146.3, "galaxy-s-base-vertical"),
  samsungModel("galaxy-s23-fe", "galaxy-s", "گلکسی S23 FE", "Galaxy S23 FE", 76.5, 158.0, "galaxy-s-plus-vertical"),
  samsungModel("galaxy-s22-ultra", "galaxy-s", "گلکسی S22 Ultra", "Galaxy S22 Ultra", 77.9, 163.3, "galaxy-s-ultra-isolated", 290),
  samsungModel("galaxy-s22-plus", "galaxy-s", "گلکسی S22 Plus", "Galaxy S22 Plus", 75.8, 157.4, "galaxy-s-plus-vertical"),
  samsungModel("galaxy-s22", "galaxy-s", "گلکسی S22", "Galaxy S22", 70.6, 146.0, "galaxy-s-base-vertical"),
  samsungModel("galaxy-s21-ultra", "galaxy-s", "گلکسی S21 Ultra", "Galaxy S21 Ultra", 75.6, 165.1, "galaxy-s-ultra-isolated", 290),
  samsungModel("galaxy-s21-plus", "galaxy-s", "گلکسی S21 Plus", "Galaxy S21 Plus", 75.6, 161.5, "galaxy-s-plus-vertical"),
  samsungModel("galaxy-s21", "galaxy-s", "گلکسی S21", "Galaxy S21", 71.2, 151.7, "galaxy-s-base-vertical"),
  samsungModel("galaxy-s21-fe", "galaxy-s", "گلکسی S21 FE", "Galaxy S21 FE", 74.5, 155.7, "galaxy-s-plus-vertical"),
  samsungModel("galaxy-s20-fe", "galaxy-s", "گلکسی S20 FE", "Galaxy S20 FE", 74.5, 159.8, "galaxy-s-plus-vertical"),

  samsungModel("galaxy-a73", "galaxy-a", "گلکسی A73", "Galaxy A73", 76.1, 163.7, "galaxy-a-triple-vertical"),
  samsungModel("galaxy-a72", "galaxy-a", "گلکسی A72", "Galaxy A72", 77.4, 165.0, "galaxy-a-triple-vertical"),
  samsungModel("galaxy-a56", "galaxy-a", "گلکسی A56", "Galaxy A56", 77.5, 162.2, "galaxy-a-triple-vertical"),
  samsungModel("galaxy-a55", "galaxy-a", "گلکسی A55", "Galaxy A55", 77.4, 161.1, "galaxy-a-triple-vertical"),
  samsungModel("galaxy-a54", "galaxy-a", "گلکسی A54", "Galaxy A54", 76.7, 158.2, "galaxy-a-triple-vertical", 275),
  samsungModel("galaxy-a53", "galaxy-a", "گلکسی A53", "Galaxy A53", 74.8, 159.6, "galaxy-a-triple-vertical"),
  samsungModel("galaxy-a52s", "galaxy-a", "گلکسی A52s", "Galaxy A52s", 75.1, 159.9, "galaxy-a-triple-vertical"),
  samsungModel("galaxy-a52", "galaxy-a", "گلکسی A52", "Galaxy A52", 75.1, 159.9, "galaxy-a-triple-vertical"),
  samsungModel("galaxy-a36", "galaxy-a", "گلکسی A36", "Galaxy A36", 78.2, 162.9, "galaxy-a-triple-vertical"),
  samsungModel("galaxy-a35", "galaxy-a", "گلکسی A35", "Galaxy A35", 78.0, 161.7, "galaxy-a-triple-vertical"),
  samsungModel("galaxy-a34", "galaxy-a", "گلکسی A34", "Galaxy A34", 78.1, 161.3, "galaxy-a-triple-vertical"),
  samsungModel("galaxy-a33", "galaxy-a", "گلکسی A33", "Galaxy A33", 74.0, 159.7, "galaxy-a-triple-vertical"),
  samsungModel("galaxy-a32", "galaxy-a", "گلکسی A32", "Galaxy A32", 73.6, 158.9, "galaxy-a-triple-vertical"),
  samsungModel("galaxy-a26", "galaxy-a", "گلکسی A26", "Galaxy A26", 77.5, 164.0, "galaxy-a-dual"),
  samsungModel("galaxy-a25", "galaxy-a", "گلکسی A25", "Galaxy A25", 76.5, 161.0, "galaxy-a-dual"),
  samsungModel("galaxy-a24", "galaxy-a", "گلکسی A24", "Galaxy A24", 77.6, 162.1, "galaxy-a-triple-vertical"),
  samsungModel("galaxy-a23", "galaxy-a", "گلکسی A23", "Galaxy A23", 76.9, 165.4, "galaxy-a-triple-vertical"),
  samsungModel("galaxy-a22", "galaxy-a", "گلکسی A22", "Galaxy A22", 76.4, 167.2, "galaxy-a-triple-vertical"),
  samsungModel("galaxy-a17", "galaxy-a", "گلکسی A17", "Galaxy A17", 77.9, 164.4, "galaxy-a-triple-vertical"),
  samsungModel("galaxy-a16", "galaxy-a", "گلکسی A16", "Galaxy A16", 77.9, 164.4, "galaxy-a-dual"),
  samsungModel("galaxy-a15", "galaxy-a", "گلکسی A15", "Galaxy A15", 76.8, 160.1, "galaxy-a-dual"),
  samsungModel("galaxy-a14", "galaxy-a", "گلکسی A14", "Galaxy A14", 78.0, 167.7, "galaxy-a-triple-vertical"),
  samsungModel("galaxy-a13", "galaxy-a", "گلکسی A13", "Galaxy A13", 76.4, 165.1, "galaxy-a-triple-vertical"),
  samsungModel("galaxy-a12", "galaxy-a", "گلکسی A12", "Galaxy A12", 75.8, 164.0, "galaxy-a-triple-vertical"),
  samsungModel("galaxy-a07", "galaxy-a", "گلکسی A07", "Galaxy A07", 77.4, 167.4, "galaxy-a-dual"),
  samsungModel("galaxy-a06", "galaxy-a", "گلکسی A06", "Galaxy A06", 77.3, 167.3, "galaxy-a-dual"),
  samsungModel("galaxy-a05s", "galaxy-a", "گلکسی A05s", "Galaxy A05s", 77.8, 168.0, "galaxy-a-triple-vertical"),
  samsungModel("galaxy-a05", "galaxy-a", "گلکسی A05", "Galaxy A05", 78.2, 168.8, "galaxy-a-dual"),
];

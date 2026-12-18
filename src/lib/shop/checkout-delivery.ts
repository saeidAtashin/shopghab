import { apiRequest } from "@/lib/api-client";

const PROVINCE_MISSING = "استان انتخاب‌شده در فهرست ارسال پیدا نشد.";
const CITY_MISSING = "شهر انتخاب‌شده در فهرست ارسال پیدا نشد.";
const ADDRESS_MISSING = "آدرس ارسال ثبت نشد.";
const DELIVERY_MISSING = "روش ارسال معتبری پیدا نشد.";
const NAME_MISSING = "نام و نام خانوادگی را وارد کنید.";

export type NamedPlace = {
  id: number;
  name: string;
};

export type DraftDeliveryInput = {
  fullName: string;
  addressDetail: string;
  provinceName: string;
  cityName: string;
  postalCode: string;
};

function readPositiveInt(value: unknown): number | null {
  const raw = typeof value === "number" ? value : typeof value === "string" ? Number(value) : NaN;
  if (!Number.isSafeInteger(raw) || raw <= 0) return null;
  return raw;
}

export function normalizePlaceName(value: string): string {
  return value
    .trim()
    .replace(/[يى]/g, "ی")
    .replace(/ك/g, "ک")
    .replace(/\u200c/g, "")
    .replace(/\s+/g, " ")
    .toLowerCase();
}

export function splitBuyerName(fullName: string): { firstName: string; lastName: string } {
  const parts = fullName.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return { firstName: "", lastName: "" };
  const firstName = parts[0].slice(0, 150);
  const lastName = (parts.length === 1 ? parts[0] : parts.slice(1).join(" ")).slice(0, 150);
  return { firstName, lastName };
}

export function parseNamedPlaces(payload: unknown): NamedPlace[] {
  const found: NamedPlace[] = [];
  const seen = new Set<number>();

  function visit(value: unknown) {
    if (Array.isArray(value)) {
      for (const item of value) visit(item);
      return;
    }
    if (!value || typeof value !== "object") return;
    const record = value as Record<string, unknown>;
    const id = readPositiveInt(record.id);
    const name = typeof record.name === "string" ? record.name.trim() : "";
    const isPlace = id !== null && name && !("postal_code" in record) && !("delivery_time" in record);
    if (isPlace && !seen.has(id)) {
      seen.add(id);
      found.push({ id, name });
    }
    if ("data" in record) visit(record.data);
    if ("results" in record) visit(record.results);
  }

  visit(payload);
  return found;
}

export function findPlaceId(places: NamedPlace[], label: string): number | null {
  const target = normalizePlaceName(label);
  if (!target) return null;
  return places.find((place) => normalizePlaceName(place.name) === target)?.id ?? null;
}

export function readCreatedAddressId(payload: unknown): number | null {
  if (!payload || typeof payload !== "object" || Array.isArray(payload)) return null;
  const root = payload as Record<string, unknown>;
  const data =
    root.data && typeof root.data === "object" && !Array.isArray(root.data)
      ? (root.data as Record<string, unknown>)
      : root;
  return readPositiveInt(data.id);
}

export function readMatchingAddressId(
  payload: unknown,
  postalCode: string,
  cityId: number,
): number | null {
  let best: number | null = null;

  function visit(value: unknown) {
    if (Array.isArray(value)) {
      for (const item of value) visit(item);
      return;
    }
    if (!value || typeof value !== "object") return;
    const record = value as Record<string, unknown>;
    const id = readPositiveInt(record.id);
    const postal = typeof record.postal_code === "string" ? record.postal_code.trim() : "";
    const city = record.city;
    const nestedCityId =
      city && typeof city === "object"
        ? readPositiveInt((city as Record<string, unknown>).id)
        : readPositiveInt(city);
    if (id !== null && postal === postalCode && nestedCityId === cityId && (best === null || id > best)) {
      best = id;
    }
    if ("data" in record) visit(record.data);
    if ("results" in record) visit(record.results);
  }

  visit(payload);
  return best;
}

function listedRecords(payload: unknown): Record<string, unknown>[] {
  const lists: unknown[][] = [];

  function take(value: unknown) {
    if (Array.isArray(value)) {
      lists.push(value);
      return;
    }
    if (!value || typeof value !== "object") return;
    const record = value as Record<string, unknown>;
    if ("results" in record) take(record.results);
    if ("data" in record) take(record.data);
  }

  take(payload);
  return lists.flatMap((list) =>
    list.filter(
      (item): item is Record<string, unknown> =>
        Boolean(item) && typeof item === "object" && !Array.isArray(item),
    ),
  );
}

export function readFirstDeliveryMethodId(payload: unknown): number | null {
  for (const record of listedRecords(payload)) {
    const id = readPositiveInt(record.id);
    if (id !== null) return id;
  }
  return null;
}

export async function attachDraftDelivery(input: DraftDeliveryInput): Promise<void> {
  const provinces = parseNamedPlaces(await apiRequest<unknown>("/locations/provinces"));
  const provinceId = findPlaceId(provinces, input.provinceName);
  if (provinceId === null) throw new Error(PROVINCE_MISSING);

  const cities = parseNamedPlaces(
    await apiRequest<unknown>(`/locations/provinces/${provinceId}/cities`),
  );
  const cityId = findPlaceId(cities, input.cityName);
  if (cityId === null) throw new Error(CITY_MISSING);

  const postalCode = input.postalCode.trim();
  const created = await apiRequest<unknown>("/user/address", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      city: cityId,
      address_detail: input.addressDetail.trim(),
      postal_code: postalCode,
      title: "ارسال سفارش",
    }),
  });

  const addressId =
    readCreatedAddressId(created) ??
    readMatchingAddressId(await apiRequest<unknown>("/user/address"), postalCode, cityId);
  if (addressId === null) throw new Error(ADDRESS_MISSING);

  const { firstName, lastName } = splitBuyerName(input.fullName);
  if (!firstName || !lastName) throw new Error(NAME_MISSING);

  await apiRequest("/order/delivery-address", {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      address_id: addressId,
      first_name: firstName,
      last_name: lastName,
    }),
  });

  const deliveryMethodId = readFirstDeliveryMethodId(
    await apiRequest<unknown>("/order/delivery-methods"),
  );
  if (deliveryMethodId === null) throw new Error(DELIVERY_MISSING);

  await apiRequest("/order/delivery-method", {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ delivery_method_id: deliveryMethodId }),
  });
}

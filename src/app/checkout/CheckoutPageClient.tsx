"use client";

import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type ChangeEvent,
  type FormEvent,
  type ReactNode,
} from "react";
import Image from "next/image";
import Link from "next/link";

import {
  ArrowLeft,
  Check,
  CheckCircle2,
  ChevronLeft,
  Clipboard,
  CreditCard,
  FileImage,
  MapPin,
  Package,
  ShieldCheck,
  ShoppingBag,
  Smartphone,
  UserRound,
  X,
} from "lucide-react";

import PendingButtonLabel from "@/app/components/auth/PendingButtonLabel";
import DockableAction from "@/app/components/ui/DockableAction";
import ZoomableImage from "@/app/components/ui/ZoomableImage";
import PhoneVerificationModal from "@/app/components/auth/PhoneVerificationModal";

import { useAuth } from "@/app/context/AuthContext";
import { useShopCart } from "@/app/context/ShopCartContext";

import {
  usePhoneVerifiedSubmit,
  VerificationCancelledError,
} from "@/app/hooks/usePhoneVerifiedSubmit";

import {
  IRAN_MOBILE_CANONICAL,
  normalizeIranPhone,
  sanitizeCanonicalMobileInput,
} from "@/lib/phone";

import {
  checkTorobPayEligibility,
  requestTorobPayPayment,
  TorobPayPaymentError,
  TOROBPAY_MAX_TOMAN,
  TOROBPAY_MIN_TOMAN,
} from "@/lib/payments/torobpay";
import {
  listedPaymentMethodId,
  listPaymentMethods,
  requestDigiPayPayment,
  type ListedPaymentMethod,
} from "@/lib/payments/digipay";

import {
  CARD_TO_CARD,
  formatCardNumber,
  type PaymentMethod,
} from "@/lib/shop/activity";

import { formatToman, submitShopOrder } from "@/lib/shop";
import { attachDraftDelivery } from "@/lib/shop/checkout-delivery";
import { ensureServerCart } from "@/lib/shop/server-cart";
import { linePreview } from "@/lib/shop/line-preview";
import { getReadyCaseById } from "@/lib/cases/ready.static";
import { getCartItemKey } from "@/lib/shop/types";

// --------------------------------------------------
// Types & Constants
// --------------------------------------------------

const INPUT_CLASS =
  "w-full rounded-xl border border-border bg-background px-4 py-3 text-sm text-foreground outline-none transition placeholder:text-muted/50 focus:border-cyan-500 focus:ring-2 focus:ring-cyan-500/10 disabled:cursor-not-allowed disabled:opacity-50";

const LABEL_CLASS = "mb-2 block text-sm font-semibold text-foreground";

const ERROR_CLASS = "mt-1.5 flex items-center gap-1.5 text-xs text-red-400";

const RECEIPT_MAX_SIZE = 5 * 1024 * 1024;

const RECEIPT_TYPES = ["image/jpeg", "image/png", "image/webp"];

type FieldErrors = {
  name?: string;
  phone?: string;
  address?: string;
  province?: string;
  city?: string;
  postalCode?: string;
  receipt?: string;
};

type CheckoutField = "name" | "phone" | "address" | "province" | "city" | "postalCode";

type PaymentOption = {
  id: PaymentMethod;
  title: string;
  description: string;
  icon: ReactNode;
};

const PAYMENT_OPTIONS: PaymentOption[] = [
  {
    id: "zarinpal",
    title: "پرداخت آنلاین",
    description: "پرداخت امن از طریق درگاه زرین‌پال",
    icon: <CreditCard className="h-5 w-5" />,
  },
  {
    id: "card_to_card",
    title: "کارت به کارت",
    description: "واریز مستقیم و ارسال تصویر رسید",
    icon: <Smartphone className="h-5 w-5" />,
  },
];

const TOROB_PAYMENT_OPTION: PaymentOption = {
  id: "torobpay",
  title: "پرداخت از طریق ترب",
  description: "خرید اعتباری ترب‌پی",
  icon: (
    <Image
      src="/payments/torobpay.webp"
      alt=""
      width={44}
      height={44}
      className="h-full w-full object-cover"
    />
  ),
};

const DIGIPAY_PAYMENT_OPTION: PaymentOption = {
  id: "digipay",
  title: "دیجی‌پی",
  description: "پرداخت اعتباری و اقساطی",
  icon: (
    <Image
      src="/payments/digipay.webp"
      alt=""
      width={44}
      height={44}
      className="h-full w-full object-cover"
    />
  ),
};

// --------------------------------------------------
// Helpers
// --------------------------------------------------

function getProfileText(value: unknown): string {
  return typeof value === "string" ? value.trim() : "";
}

function getProfileDefaults(user: unknown) {
  if (!user || typeof user !== "object") {
    return {
      name: "",
      phone: "",
      address: "",
    };
  }

  const profile = user as Record<string, unknown>;

  const firstName = getProfileText(profile.first_name);
  const lastName = getProfileText(profile.last_name);

  const name =
    getProfileText(profile.full_name) ||
    getProfileText(profile.name) ||
    [firstName, lastName].filter(Boolean).join(" ");

  const rawAddress =
    profile.default_address ?? profile.shipping_address ?? profile.address;

  let address = "";

  if (typeof rawAddress === "string") {
    address = rawAddress.trim();
  } else if (rawAddress && typeof rawAddress === "object") {
    const addressObject = rawAddress as Record<string, unknown>;

    address =
      getProfileText(addressObject.full_address) ||
      getProfileText(addressObject.address) ||
      getProfileText(addressObject.text);
  }

  const phone =
    getProfileText(profile.phone_number) || getProfileText(profile.phone);

  return {
    name,
    phone,
    address,
  };
}

function getReceiptError(file: File | null): string | undefined {
  if (!file) {
    return "لطفاً تصویر رسید پرداخت را انتخاب کنید.";
  }

  if (!RECEIPT_TYPES.includes(file.type)) {
    return "فرمت تصویر باید JPG، PNG یا WebP باشد.";
  }

  if (file.size > RECEIPT_MAX_SIZE) {
    return "حجم تصویر نباید بیشتر از ۵ مگابایت باشد.";
  }

  return undefined;
}

function formatQuantity(quantity: number) {
  return new Intl.NumberFormat("fa-IR").format(quantity);
}

function normalizePostalCode(value: string): string {
  const digits = value
    .replace(/[۰-۹]/g, (digit) => String("۰۱۲۳۴۵۶۷۸۹".indexOf(digit)))
    .replace(/[٠-٩]/g, (digit) => String("٠١٢٣٤٥٦٧٨٩".indexOf(digit)))
    .replace(/\D/g, "");
  return digits.slice(0, 10);
}

function deliveryAddress(
  street: string,
  province: string,
  city: string,
  postalCode: string,
): string {
  return [street.trim(), `${province.trim()}، ${city.trim()}`, `کد پستی: ${postalCode}`]
    .filter((part) => part.trim().length > 0)
    .join("\n");
}

// --------------------------------------------------
// Small Components
// --------------------------------------------------

function SectionHeading({
  icon,
  title,
  description,
}: {
  icon: ReactNode;
  title: string;
  description?: string;
}) {
  return (
    <div className="mb-6 flex items-start gap-3">
      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-cyan-500/10 text-cyan-400">
        {icon}
      </div>

      <div className="min-w-0">
        <h2 className="font-bold text-foreground">{title}</h2>

        {description && (
          <p className="mt-1 text-xs leading-6 text-muted">{description}</p>
        )}
      </div>
    </div>
  );
}

function FieldError({ children }: { children?: ReactNode }) {
  if (!children) return null;

  return (
    <p className={ERROR_CLASS}>
      <X className="h-3.5 w-3.5 shrink-0" />
      {children}
    </p>
  );
}

function FormField({
  label,
  children,
  error,
  required,
  htmlFor,
}: {
  label: string;
  children: ReactNode;
  error?: string;
  required?: boolean;
  htmlFor?: string;
}) {
  return (
    <div className="min-w-0">
      {htmlFor ? (
        <label htmlFor={htmlFor} className={LABEL_CLASS}>
          {label}

          {required && <span className="mr-1 text-red-400">*</span>}
        </label>
      ) : (
        <p className={LABEL_CLASS}>
          {label}

          {required && <span className="mr-1 text-red-400">*</span>}
        </p>
      )}

      {children}

      <FieldError>{error}</FieldError>
    </div>
  );
}

// --------------------------------------------------
// Main Component
// --------------------------------------------------

export default function CheckoutPageClient() {
  const { user, loading: authLoading } = useAuth();

  const { requestSubmit, verifying, modalOpen, modalProps } =
    usePhoneVerifiedSubmit();

  const { items, subtotal, clearCart } = useShopCart();

  // ----------------------------------------------
  // Profile Defaults
  // ----------------------------------------------

  const profileDefaults = useMemo(() => getProfileDefaults(user), [user]);

  const profilePhone = useMemo(
    () => normalizeIranPhone(profileDefaults.phone) ?? "",
    [profileDefaults.phone],
  );

  // ----------------------------------------------
  // Form State
  // ----------------------------------------------

  // null means the user has not manually changed this field.
  // This allows asynchronous profile data to populate the form.

  const [nameOverride, setNameOverride] = useState<string | null>(null);
  const [phoneOverride, setPhoneOverride] = useState<string | null>(null);
  const [addressOverride, setAddressOverride] = useState<string | null>(null);

  const name = nameOverride ?? profileDefaults.name;
  const phone = phoneOverride ?? profilePhone;
  const address = addressOverride ?? profileDefaults.address;

  const [note, setNote] = useState("");
  const [province, setProvince] = useState("");
  const [city, setCity] = useState("");
  const [postalCode, setPostalCode] = useState("");
  const [torobEligible, setTorobEligible] = useState(false);
  const [torobTitle, setTorobTitle] = useState("");
  const [torobDescription, setTorobDescription] = useState("");
  const [digipayOption, setDigipayOption] = useState<PaymentOption | null>(null);
  const [listedMethods, setListedMethods] = useState<ListedPaymentMethod[]>([]);

  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>("zarinpal");

  const [receipt, setReceipt] = useState<File | null>(null);
  const [receiptPreview, setReceiptPreview] = useState<string | null>(null);

  const [copied, setCopied] = useState(false);
  const [loading, setLoading] = useState(false);

  const [errors, setErrors] = useState<FieldErrors>({});
  const [submitError, setSubmitError] = useState<string | null>(null);

  const [couponInput, setCouponInput] = useState("");
  const [appliedCoupon, setAppliedCoupon] = useState<{
    code: string;
    subtotal: number;
    discountAmount: number;
    payable: number;
  } | null>(null);
  const [couponError, setCouponError] = useState<string | null>(null);
  const [couponNotice, setCouponNotice] = useState<string | null>(null);
  const [couponBusy, setCouponBusy] = useState(false);

  const receiptReaderRef = useRef<FileReader | null>(null);

  // Abort an unfinished receipt preview when the component unmounts.
  useEffect(() => {
    return () => {
      receiptReaderRef.current?.abort();
    };
  }, []);

  useEffect(() => {
    if (subtotal < TOROBPAY_MIN_TOMAN || subtotal > TOROBPAY_MAX_TOMAN) {
      setTorobEligible(false);
      setTorobTitle("");
      setTorobDescription("");
      setPaymentMethod((current) => (current === "torobpay" ? "zarinpal" : current));
      return;
    }

    const controller = new AbortController();
    let active = true;

    void checkTorobPayEligibility(subtotal, controller.signal)
      .then((result) => {
        if (!active) return;
        setTorobEligible(result.eligible);
        setTorobTitle(result.title?.trim() || "");
        setTorobDescription(result.description?.trim() || "");
        if (!result.eligible) {
          setPaymentMethod((current) =>
            current === "torobpay" ? "zarinpal" : current,
          );
        }
      })
      .catch(() => undefined);

    return () => {
      active = false;
      controller.abort();
    };
  }, [subtotal]);

  useEffect(() => {
    if (authLoading) return;
    if (!user) {
      setListedMethods([]);
      setDigipayOption(null);
      setPaymentMethod((current) => (current === "digipay" ? "zarinpal" : current));
      return;
    }

    const controller = new AbortController();
    let active = true;

    void listPaymentMethods(controller.signal)
      .then((methods) => {
        if (!active) return;
        setListedMethods(methods);
        const digipay = methods.find((method) => method.code.trim().toLowerCase() === "digipay");
        if (!digipay) {
          setDigipayOption(null);
          setPaymentMethod((current) => (current === "digipay" ? "zarinpal" : current));
          return;
        }
        setDigipayOption({
          ...DIGIPAY_PAYMENT_OPTION,
          title: digipay.title?.trim() || DIGIPAY_PAYMENT_OPTION.title,
          description: digipay.description?.trim() || DIGIPAY_PAYMENT_OPTION.description,
        });
      })
      .catch(() => {
        if (!active) return;
        setListedMethods([]);
        setDigipayOption(null);
        setPaymentMethod((current) => (current === "digipay" ? "zarinpal" : current));
      });

    return () => {
      active = false;
      controller.abort();
    };
  }, [authLoading, user]);

  // ----------------------------------------------
  // Cart Items
  // ----------------------------------------------

  type DisplayCartItem = {
    item: (typeof items)[number];
    product: NonNullable<ReturnType<typeof getReadyCaseById>> | null;
    key: string;
    preview: ReturnType<typeof linePreview>;
  };

  const displayItems = useMemo<DisplayCartItem[]>(() => {
    const result: DisplayCartItem[] = [];

    for (const item of items) {
      const preview = linePreview(item, {
        allowData: true,
      });

      if (item.kind === "ready") {
        const product = getReadyCaseById(item.productId);

        if (!product) continue;

        result.push({
          item,
          product,
          key: getCartItemKey(item),
          preview,
        });

        continue;
      }

      result.push({
        item,
        product: null,
        key: getCartItemKey(item),
        preview,
      });
    }

    return result;
  }, [items]);

  // ----------------------------------------------
  // Derived Values
  // ----------------------------------------------

  const isCardToCard = paymentMethod === "card_to_card";
  const isTorobPay = paymentMethod === "torobpay";
  const isDigiPay = paymentMethod === "digipay";
  const payable = isCardToCard && appliedCoupon ? appliedCoupon.payable : subtotal;
  const discountAmount = isCardToCard && appliedCoupon ? appliedCoupon.discountAmount : 0;
  const [onlineOption, cardOption] = PAYMENT_OPTIONS;
  const visiblePaymentOptions: PaymentOption[] = [
    onlineOption,
    ...(digipayOption ? [digipayOption] : []),
    ...(torobEligible
      ? [
          {
            ...TOROB_PAYMENT_OPTION,
            title: torobTitle || TOROB_PAYMENT_OPTION.title,
            description: torobDescription || TOROB_PAYMENT_OPTION.description,
          },
        ]
      : []),
    cardOption,
  ];

  const isProcessing = loading || verifying;

  const totalQuantity = useMemo(
    () => items.reduce((total, item) => total + item.qty, 0),
    [items],
  );

  useEffect(() => {
    setAppliedCoupon(null);
    setCouponNotice(null);
  }, [items, phone]);

  async function applyCoupon() {
    setCouponError(null);
    setCouponNotice(null);

    if (!isCardToCard) {
      setCouponError("کد تخفیف فعلاً فقط با پرداخت کارت‌به‌کارت قابل استفاده است.");
      return;
    }

    if (!IRAN_MOBILE_CANONICAL.test(phone)) {
      setCouponError("برای اعمال کد تخفیف ابتدا شماره موبایل معتبر را وارد کنید.");
      document.getElementById("checkout-phone")?.focus();
      return;
    }

    const code = couponInput.trim();
    if (!code) {
      setCouponError("کد تخفیف را وارد کنید.");
      return;
    }

    setCouponBusy(true);
    try {
      const response = await fetch("/api/shop/coupons/validate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code, phone, items }),
      });
      const result = (await response.json().catch(() => ({}))) as {
        code?: string;
        subtotal?: number;
        discountAmount?: number;
        payable?: number;
        error?: string;
      };
      if (
        !response.ok ||
        !result.code ||
        typeof result.discountAmount !== "number" ||
        typeof result.payable !== "number" ||
        typeof result.subtotal !== "number"
      ) {
        throw new Error(result.error || "کد تخفیف اعمال نشد.");
      }
      setAppliedCoupon({
        code: result.code,
        subtotal: result.subtotal,
        discountAmount: result.discountAmount,
        payable: result.payable,
      });
      setCouponInput(result.code);
      setCouponNotice("کد تخفیف اعمال شد.");
    } catch (error) {
      setAppliedCoupon(null);
      setCouponError(error instanceof Error ? error.message : "کد تخفیف اعمال نشد.");
    } finally {
      setCouponBusy(false);
    }
  }

  // ----------------------------------------------
  // Form Helpers
  // ----------------------------------------------

  function updateField(field: CheckoutField, value: string) {
    setErrors((current) => ({
      ...current,
      [field]: undefined,
    }));

    setSubmitError(null);

    switch (field) {
      case "name":
        setNameOverride(value);
        break;

      case "phone":
        setPhoneOverride(value);
        break;

      case "address":
        setAddressOverride(value);
        break;

      case "province":
        setProvince(value);
        break;

      case "city":
        setCity(value);
        break;

      case "postalCode":
        setPostalCode(normalizePostalCode(value));
        break;
    }
  }

  function validateForm(): boolean {
    const nextErrors: FieldErrors = {};

    if (!name.trim()) {
      nextErrors.name = "نام و نام خانوادگی را وارد کنید.";
    }

    if (!IRAN_MOBILE_CANONICAL.test(phone)) {
      nextErrors.phone = "شماره موبایل باید ۱۱ رقم و با ۰۹ شروع شود.";
    }

    if (!address.trim()) {
      nextErrors.address = "آدرس کامل محل تحویل را وارد کنید.";
    }

    if (province.trim().length < 2) {
      nextErrors.province = "استان را وارد کنید.";
    }
    if (city.trim().length < 2) {
      nextErrors.city = "شهر را وارد کنید.";
    }
    if (!/^\d{10}$/.test(postalCode)) {
      nextErrors.postalCode = "کد پستی باید ۱۰ رقم باشد.";
    }

    if (isCardToCard) {
      const receiptError = getReceiptError(receipt);

      if (receiptError) {
        nextErrors.receipt = receiptError;
      }
    }

    setErrors(nextErrors);

    if (Object.keys(nextErrors).length > 0) {
      const firstInvalid = Object.keys(nextErrors)[0];

      document.getElementById(`checkout-${firstInvalid}`)?.focus();

      return false;
    }

    return true;
  }

  // ----------------------------------------------
  // Clipboard
  // ----------------------------------------------

  async function copyCardNumber() {
    try {
      await navigator.clipboard.writeText(CARD_TO_CARD.number);

      setCopied(true);

      window.setTimeout(() => {
        setCopied(false);
      }, 1800);
    } catch {
      setCopied(false);
      setSubmitError("کپی شماره کارت انجام نشد.");
    }
  }

  // ----------------------------------------------
  // Receipt Upload
  // ----------------------------------------------

  function handleReceiptChange(event: ChangeEvent<HTMLInputElement>) {
    // Cancel previous file reading if another file was selected.
    receiptReaderRef.current?.abort();
    receiptReaderRef.current = null;

    const file = event.target.files?.[0] ?? null;

    setReceipt(file);
    setReceiptPreview(null);
    setSubmitError(null);

    const receiptError = getReceiptError(file);

    setErrors((current) => ({
      ...current,
      receipt: receiptError,
    }));

    if (!file || receiptError) return;

    const reader = new FileReader();

    receiptReaderRef.current = reader;

    reader.onload = () => {
      if (
        receiptReaderRef.current === reader &&
        typeof reader.result === "string"
      ) {
        setReceiptPreview(reader.result);
        receiptReaderRef.current = null;
      }
    };

    reader.onerror = () => {
      if (receiptReaderRef.current !== reader) return;

      receiptReaderRef.current = null;
      setReceiptPreview(null);
      setSubmitError("خواندن تصویر رسید انجام نشد.");
    };

    reader.readAsDataURL(file);
  }

  function removeReceipt() {
    receiptReaderRef.current?.abort();
    receiptReaderRef.current = null;

    setReceipt(null);
    setReceiptPreview(null);
    setSubmitError(null);

    setErrors((current) => ({
      ...current,
      receipt: undefined,
    }));

    const input = document.getElementById(
      "checkout-receipt",
    ) as HTMLInputElement | null;

    if (input) {
      input.value = "";
    }
  }

  // ----------------------------------------------
  // Payment Processing
  // ----------------------------------------------

  async function processPayment() {
    setLoading(true);

    const gateway =
      paymentMethod === "torobpay"
        ? "torobpay"
        : paymentMethod === "digipay"
          ? "digipay"
          : "zarinpal";
    const onlineMethodId =
      isCardToCard || isTorobPay
        ? null
        : listedPaymentMethodId(await listPaymentMethods(), gateway);
    if (!isCardToCard && !isTorobPay && onlineMethodId === null) {
      throw new Error("این روش پرداخت الان در دسترس نیست.");
    }

    const payload = {
      name: name.trim(),
      phone,
      address: deliveryAddress(address, province, city, postalCode),
      street: address.trim(),
      province: province.trim(),
      city: city.trim(),
      postalCode,
      note: note.trim() || undefined,
      items,
    };

    // --------------------------------------------
    // Card to Card
    // --------------------------------------------

    if (isCardToCard) {
      if (!receipt) {
        throw new Error("لطفاً تصویر رسید پرداخت را انتخاب کنید.");
      }

      const body = new FormData();

      body.set("name", payload.name);
      body.set("phone", payload.phone);
      body.set("address", payload.address);
      body.set("street", payload.street);
      body.set("province", payload.province);
      body.set("city", payload.city);
      body.set("postalCode", payload.postalCode);
      body.set("items", JSON.stringify(payload.items));
      body.set("receipt", receipt);

      if (payload.note) {
        body.set("note", payload.note);
      }

      if (appliedCoupon?.code) {
        body.set("couponCode", appliedCoupon.code);
      }

      const response = await fetch("/api/shop/card-orders", {
        method: "POST",
        body,
      });

      const result = (await response.json().catch(() => ({}))) as {
        orderId?: string;
        orderCode?: string;
        error?: string;
      };

      if (!response.ok || !result.orderCode) {
        throw new Error(result.error || "ثبت سفارش انجام نشد.");
      }

      clearCart();

      const callbackParams = new URLSearchParams({
        orderId: result.orderId ?? "",
        local: "1",
        code: result.orderCode,
        method: "card",
      });

      window.location.href = `/payment/callback?${callbackParams.toString()}`;

      return;
    }

    // --------------------------------------------
    // Create Online Order
    // --------------------------------------------

    const draftOrderId = await ensureServerCart(items);
    await attachDraftDelivery({
      fullName: payload.name,
      addressDetail: address.trim(),
      provinceName: province,
      cityName: city,
      postalCode,
    });

    if (isTorobPay || isDigiPay) {
      const orderId = String(draftOrderId);
      const recordResponse = await fetch("/api/shop/orders/record", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          orderId,
          orderCode: orderId,
          paymentMethod: isTorobPay ? "torobpay" : "digipay",
          ...payload,
        }),
      });

      if (!recordResponse.ok) {
        const result = (await recordResponse.json().catch(() => ({}))) as {
          error?: string;
        };
        throw new Error(result.error || "ثبت اطلاعات سفارش انجام نشد.");
      }

      const payment = isTorobPay
        ? await requestTorobPayPayment(draftOrderId)
        : await requestDigiPayPayment(draftOrderId);

      window.location.href = payment.paymentUrl;
      return;
    }

    // --------------------------------------------
    // ZarinPal starts from the shop order response
    // --------------------------------------------

    if (onlineMethodId === null) {
      throw new Error("این روش پرداخت الان در دسترس نیست.");
    }

    const order = await submitShopOrder(onlineMethodId);

    const recordResponse = await fetch("/api/shop/orders/record", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        orderId: order.orderId,
        orderCode: order.orderCode,
        ...payload,
      }),
    });

    if (!recordResponse.ok) {
      const result = (await recordResponse.json().catch(() => ({}))) as {
        error?: string;
      };

      throw new Error(result.error || "ثبت اطلاعات سفارش انجام نشد.");
    }

    if (!order.paymentUrl) {
      throw new Error("لینک پرداخت از درگاه دریافت نشد.");
    }

    window.location.href = order.paymentUrl;
  }

  // ----------------------------------------------
  // Submit
  // ----------------------------------------------

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (isProcessing || modalOpen) return;

    setSubmitError(null);

    if (!validateForm()) return;

    if (displayItems.length === 0) {
      setSubmitError("سبد خرید شما خالی است.");
      return;
    }

    try {
      await requestSubmit(phone, processPayment);
    } catch (error) {
      if (error instanceof VerificationCancelledError) {
        return;
      }

      if (error instanceof TorobPayPaymentError && error.focusPostalCode) {
        setErrors((current) => ({
          ...current,
          postalCode: error.message,
        }));
        document.getElementById("checkout-postalCode")?.focus();
      }

      setSubmitError(
        error instanceof Error ? error.message : "خطایی در ثبت سفارش رخ داد.",
      );
    } finally {
      setLoading(false);
    }
  }

  // ----------------------------------------------
  // Empty Cart
  // ----------------------------------------------

  if (displayItems.length === 0) {
    return (
      <main
        id="main"
        tabIndex={-1}
        className="mx-auto flex min-h-[65vh] max-w-2xl flex-col items-center justify-center px-4 py-20 text-center outline-none"
      >
        <div className="mb-6 flex h-24 w-24 items-center justify-center rounded-3xl border border-border bg-card text-muted">
          <ShoppingBag className="h-10 w-10" />
        </div>

        <h1 className="text-2xl font-black text-foreground">
          سبد خرید شما خالی است
        </h1>

        <p className="mt-3 max-w-sm text-sm leading-7 text-muted">
          هنوز محصولی برای خرید انتخاب نکرده‌اید. طرح موردعلاقه‌تان را انتخاب
          کنید و دوباره به اینجا برگردید.
        </p>

        <Link
          href="/cart"
          className="mt-7 inline-flex items-center gap-2 rounded-xl bg-cyan-500 px-6 py-3 text-sm font-bold text-black transition hover:bg-cyan-400"
        >
          بازگشت به سبد خرید
          <ChevronLeft className="h-4 w-4" />
        </Link>
      </main>
    );
  }

  // ----------------------------------------------
  // Checkout UI
  // ----------------------------------------------

  return (
    <main
      id="main"
      tabIndex={-1}
      className="mx-auto max-w-6xl px-4 pb-32 pt-[7.75rem] xl:pt-[8.5rem] outline-none sm:px-6 lg:pb-20"
    >
      {/* Header */}

      <div className="mb-8">
        <Link
          href="/cart"
          className="mb-5 inline-flex items-center gap-2 text-xs text-muted transition hover:text-cyan-400"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          بازگشت به سبد خرید
        </Link>

        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="text-2xl font-black tracking-tight text-foreground sm:text-3xl">
              تکمیل سفارش
            </h1>

            <p className="mt-2 text-sm text-muted">
              اطلاعات ارسال و روش پرداخت خود را مشخص کنید.
            </p>
          </div>

          <div className="flex items-center gap-2 rounded-full border border-cyan-500/20 bg-cyan-500/5 px-4 py-2 text-xs font-medium text-cyan-400">
            <ShieldCheck className="h-4 w-4" />
            پرداخت امن
          </div>
        </div>

        {/* Progress */}

        <div className="mt-7 flex items-center gap-2">
          <div className="h-1 flex-1 rounded-full bg-cyan-500" />
          <div className="h-1 flex-1 rounded-full bg-cyan-500" />
          <div className="h-1 flex-1 rounded-full bg-border" />
        </div>

        <div className="mt-2 flex justify-between text-[10px] text-muted">
          <span>سبد خرید</span>
          <span className="font-bold text-cyan-400">اطلاعات و پرداخت</span>
          <span>تکمیل سفارش</span>
        </div>
      </div>

      <form onSubmit={onSubmit} noValidate>
        <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[minmax(0,1fr)_360px]">
          {/* Main Form */}

          <div className="min-w-0 space-y-6">
            {/* Customer Information */}

            <section className="rounded-2xl border border-border bg-card/60 p-5 sm:p-7">
              <SectionHeading
                icon={<UserRound className="h-5 w-5" />}
                title="اطلاعات گیرنده"
                description="مشخصات فردی که سفارش را تحویل می‌گیرد."
              />

              <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                <FormField
                  label="نام و نام خانوادگی"
                  htmlFor="checkout-name"
                  required
                  error={errors.name}
                >
                  <input
                    id="checkout-name"
                    type="text"
                    value={name}
                    onChange={(event) =>
                      updateField("name", event.target.value)
                    }
                    placeholder="نام کامل گیرنده"
                    autoComplete="name"
                    className={INPUT_CLASS}
                    aria-invalid={Boolean(errors.name)}
                  />
                </FormField>

                <FormField
                  label="شماره موبایل"
                  htmlFor="checkout-phone"
                  required
                  error={errors.phone}
                >
                  <input
                    id="checkout-phone"
                    type="tel"
                    value={phone}
                    onChange={(event) =>
                      updateField(
                        "phone",
                        sanitizeCanonicalMobileInput(event.target.value),
                      )
                    }
                    inputMode="numeric"
                    maxLength={11}
                    pattern="09[0-9]{9}"
                    placeholder="09123456789"
                    autoComplete="tel"
                    dir="ltr"
                    className={`${INPUT_CLASS} text-left`}
                    aria-invalid={Boolean(errors.phone)}
                  />
                </FormField>
              </div>

              <div className="mt-4 flex items-start gap-2 rounded-xl bg-background/70 p-3 text-xs leading-6 text-muted">
                <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-cyan-400" />
                شماره موبایل برای تأیید سفارش و هماهنگی ارسال استفاده می‌شود.
              </div>
            </section>

            {/* Shipping Information */}

            <section className="rounded-2xl border border-border bg-card/60 p-5 sm:p-7">
              <SectionHeading
                icon={<MapPin className="h-5 w-5" />}
                title="آدرس تحویل"
                description="آدرس دقیق محل دریافت سفارش را وارد کنید."
              />

              <FormField
                label="آدرس کامل"
                htmlFor="checkout-address"
                required
                error={errors.address}
              >
                <textarea
                  id="checkout-address"
                  value={address}
                  onChange={(event) =>
                    updateField("address", event.target.value)
                  }
                  rows={4}
                  placeholder="خیابان، کوچه، پلاک و واحد"
                  autoComplete="street-address"
                  className={`${INPUT_CLASS} min-h-28 resize-y leading-7`}
                  aria-invalid={Boolean(errors.address)}
                />
              </FormField>

              <div className="mt-5 grid grid-cols-1 gap-5 sm:grid-cols-3">
                  <FormField
                    label="استان"
                    htmlFor="checkout-province"
                    required
                    error={errors.province}
                  >
                    <input
                      id="checkout-province"
                      type="text"
                      value={province}
                      onChange={(event) =>
                        updateField("province", event.target.value)
                      }
                      placeholder="مثلاً تهران"
                      autoComplete="address-level1"
                      className={INPUT_CLASS}
                      aria-invalid={Boolean(errors.province)}
                    />
                  </FormField>

                  <FormField
                    label="شهر"
                    htmlFor="checkout-city"
                    required
                    error={errors.city}
                  >
                    <input
                      id="checkout-city"
                      type="text"
                      value={city}
                      onChange={(event) => updateField("city", event.target.value)}
                      placeholder="مثلاً تهران"
                      autoComplete="address-level2"
                      className={INPUT_CLASS}
                      aria-invalid={Boolean(errors.city)}
                    />
                  </FormField>

                  <FormField
                    label="کد پستی"
                    htmlFor="checkout-postalCode"
                    required
                    error={errors.postalCode}
                  >
                    <input
                      id="checkout-postalCode"
                      type="text"
                      value={postalCode}
                      onChange={(event) =>
                        updateField("postalCode", event.target.value)
                      }
                      inputMode="numeric"
                      maxLength={10}
                      placeholder="1234567890"
                      autoComplete="postal-code"
                      dir="ltr"
                      className={`${INPUT_CLASS} text-left`}
                      aria-invalid={Boolean(errors.postalCode)}
                    />
                  </FormField>
                </div>

              <div className="mt-5">
                <FormField label="توضیحات سفارش" htmlFor="checkout-note">
                  <textarea
                    id="checkout-note"
                    value={note}
                    onChange={(event) => setNote(event.target.value)}
                    rows={2}
                    placeholder="توضیحات تکمیلی برای ارسال، زمان تحویل و..."
                    className={`${INPUT_CLASS} min-h-20 resize-y leading-7`}
                  />
                </FormField>
              </div>
            </section>

            {/* Payment Method */}

            <section className="rounded-2xl border border-border bg-card/60 p-5 sm:p-7">
              <SectionHeading
                icon={<CreditCard className="h-5 w-5" />}
                title="روش پرداخت"
                description="روش پرداخت مناسب خود را انتخاب کنید."
              />

              <div className="space-y-3">
                {visiblePaymentOptions.map((option) => {
                  const selected = paymentMethod === option.id;

                  return (
                    <label
                      key={option.id}
                      className={`flex cursor-pointer items-center gap-3 rounded-xl border p-4 transition ${
                        selected
                          ? "border-cyan-500 bg-cyan-500/5"
                          : "border-border bg-background/40 hover:border-cyan-500/40"
                      }`}
                    >
                      <input
                        type="radio"
                        name="paymentMethod"
                        value={option.id}
                        checked={selected}
                        onChange={() => {
                          setPaymentMethod(option.id);
                          setSubmitError(null);
                          if (option.id !== "card_to_card" && (appliedCoupon || couponInput.trim())) {
                            setAppliedCoupon(null);
                            setCouponNotice("کد تخفیف فعلاً فقط با پرداخت کارت‌به‌کارت قابل استفاده است.");
                          } else {
                            setCouponNotice(null);
                          }
                        }}
                        className="sr-only"
                      />

                      <div
                        className={`flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-xl ${
                          option.id === "torobpay" || option.id === "digipay"
                            ? "bg-black"
                            : selected
                              ? "bg-cyan-500/15 text-cyan-400"
                              : "bg-card text-muted"
                        }`}
                      >
                        {option.icon}
                      </div>

                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-bold text-foreground">
                          {option.title}
                        </p>

                        <p className="mt-1 text-xs text-muted">
                          {option.description}
                        </p>
                      </div>

                      <div
                        className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full border ${
                          selected
                            ? "border-cyan-500 bg-cyan-500 text-black"
                            : "border-border"
                        }`}
                      >
                        {selected && <Check className="h-3.5 w-3.5" />}
                      </div>
                    </label>
                  );
                })}
              </div>

              {/* Card to Card Details */}

              {isCardToCard && (
                <div className="mt-5 space-y-5 rounded-2xl border border-cyan-500/20 bg-cyan-500/[0.04] p-4 sm:p-5">
                  <div className="flex items-center gap-2">
                    <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-cyan-500/10 text-cyan-400">
                      <CreditCard className="h-4 w-4" />
                    </div>

                    <div>
                      <p className="text-sm font-bold text-foreground">
                        اطلاعات کارت مقصد
                      </p>

                      <p className="mt-1 text-[11px] text-muted">
                        مبلغ {formatToman(payable)} را به کارت زیر واریز کنید.
                      </p>
                    </div>
                  </div>

                  <div className="rounded-xl border border-border bg-background p-4">
                    <p className="text-xs text-muted">به نام</p>

                    <p className="mt-1 font-bold text-foreground">
                      {CARD_TO_CARD.holder}
                    </p>

                    <div className="my-4 h-px bg-border" />

                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div className="min-w-0">
                        <p className="text-xs text-muted">شماره کارت</p>

                        <p
                          className="mt-2 font-mono text-lg font-bold tracking-wider text-foreground"
                          dir="ltr"
                        >
                          {formatCardNumber(CARD_TO_CARD.number)}
                        </p>
                      </div>

                      <button
                        type="button"
                        onClick={() => void copyCardNumber()}
                        className="inline-flex items-center gap-2 rounded-lg border border-border px-3 py-2 text-xs font-bold text-foreground transition hover:border-cyan-500 hover:text-cyan-400"
                      >
                        {copied ? (
                          <CheckCircle2 className="h-4 w-4 text-green-400" />
                        ) : (
                          <Clipboard className="h-4 w-4" />
                        )}

                        {copied ? "کپی شد" : "کپی شماره کارت"}
                      </button>
                    </div>
                  </div>

                  <div>
                    <FormField
                      label="تصویر رسید پرداخت"
                      required
                      error={errors.receipt}
                    >
                      <label
                        htmlFor="checkout-receipt"
                        className="flex cursor-pointer flex-col items-center justify-center rounded-xl border border-dashed border-border bg-background/60 px-4 py-6 text-center transition hover:border-cyan-500/60"
                      >
                        <FileImage className="mb-3 h-8 w-8 text-cyan-400" />

                        <span className="text-sm font-bold text-foreground">
                          انتخاب تصویر رسید
                        </span>

                        <span className="mt-2 text-xs text-muted">
                          JPG، PNG یا WebP، حداکثر ۵ مگابایت
                        </span>

                        <input
                          id="checkout-receipt"
                          type="file"
                          accept="image/jpeg,image/png,image/webp"
                          onChange={handleReceiptChange}
                          className="sr-only"
                        />
                      </label>
                    </FormField>

                    {receiptPreview && (
                      <div className="mt-4 rounded-xl border border-border bg-background p-3">
                        <div className="mb-3 flex items-center justify-between gap-2">
                          <div className="min-w-0">
                            <p className="truncate text-xs font-bold text-foreground">
                              {receipt?.name}
                            </p>

                            <p className="mt-1 text-[10px] text-muted">
                              {((receipt?.size ?? 0) / 1024).toFixed(0)} KB
                            </p>
                          </div>

                          <button
                            type="button"
                            onClick={removeReceipt}
                            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-muted transition hover:bg-red-500/10 hover:text-red-400"
                            aria-label="حذف رسید"
                          >
                            <X className="h-4 w-4" />
                          </button>
                        </div>

                        <ZoomableImage
                          src={receiptPreview}
                          alt="پیش‌نمایش رسید پرداخت"
                          className="block"
                          imgClassName="max-h-52 w-full rounded-lg object-contain"
                        />
                      </div>
                    )}
                  </div>
                </div>
              )}
            </section>

            {/* Error */}

            {submitError && (
              <div
                role="alert"
                className="flex items-start gap-3 rounded-xl border border-red-500/20 bg-red-500/5 p-4 text-sm text-red-400"
              >
                <X className="mt-0.5 h-4 w-4 shrink-0" />

                <p className="leading-6">{submitError}</p>
              </div>
            )}
          </div>

          {/* Order Summary */}

          <aside className="min-w-0 space-y-4 lg:sticky lg:top-24">
            <section className="overflow-hidden rounded-2xl border border-border bg-card/60">
              <div className="flex items-center justify-between border-b border-border p-5">
                <div className="flex items-center gap-2">
                  <Package className="h-5 w-5 text-cyan-400" />

                  <h2 className="font-bold text-foreground">خلاصه سفارش</h2>
                </div>

                <span className="rounded-full bg-cyan-500/10 px-3 py-1 text-xs font-bold text-cyan-400">
                  {formatQuantity(totalQuantity)} کالا
                </span>
              </div>

              <div className="max-h-[420px] space-y-4 overflow-y-auto p-5">
                {displayItems.map((entry) => (
                  <div
                    key={entry.key}
                    className="flex min-w-0 items-center gap-3"
                  >
                    <div className="h-[68px] w-[60px] shrink-0 overflow-hidden rounded-xl border border-border bg-background">
                      {entry.preview ? (
                        <ZoomableImage
                          src={entry.preview.src}
                          alt={entry.preview.alt}
                          className="h-full w-full"
                          imgClassName="h-full w-full object-cover"
                        />
                      ) : (
                        <div className="flex h-full items-center justify-center text-muted">
                          <Package className="h-6 w-6" />
                        </div>
                      )}
                    </div>

                    <div className="min-w-0 flex-1">
                      <p className="line-clamp-2 text-xs font-bold leading-6 text-foreground">
                        {entry.item.kind === "ready"
                          ? (entry.product?.title ?? "محصول آماده")
                          : entry.item.kind === "catalog"
                            ? `طرح پیش‌ساخته: ${entry.item.title}`
                            : entry.item.title}
                      </p>

                      <p className="mt-1 text-xs text-muted">
                        تعداد: {formatQuantity(entry.item.qty)}
                      </p>
                    </div>
                  </div>
                ))}
              </div>

              <div className="space-y-4 border-t border-border p-5">
                <div className="flex items-center justify-between text-sm">
                  <span className="text-muted">تعداد محصولات</span>

                  <span className="font-medium text-foreground">
                    {formatQuantity(totalQuantity)}
                  </span>
                </div>

                <div className="space-y-3 rounded-xl border border-border bg-background/40 p-3">
                  <p className="text-sm font-semibold text-foreground">کد تخفیف</p>
                  <p className="text-[11px] leading-5 text-muted">
                    کد تخفیف فعلاً فقط با پرداخت کارت‌به‌کارت اعمال می‌شود.
                  </p>
                  <div className="flex gap-2">
                    <input
                      id="checkout-coupon"
                      value={couponInput}
                      onChange={(event) => {
                        setCouponInput(event.target.value.toUpperCase());
                        setCouponError(null);
                      }}
                      placeholder="مثلاً FIRST10"
                      dir="ltr"
                      className={`${INPUT_CLASS} text-left`}
                    />
                    <button
                      type="button"
                      disabled={couponBusy || !isCardToCard}
                      onClick={() => void applyCoupon()}
                      className="shrink-0 rounded-xl bg-cyan-500 px-4 py-2 text-xs font-bold text-black disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      {couponBusy ? "..." : "اعمال"}
                    </button>
                  </div>
                  {appliedCoupon ? (
                    <button
                      type="button"
                      onClick={() => {
                        setAppliedCoupon(null);
                        setCouponNotice("کد تخفیف حذف شد.");
                      }}
                      className="text-xs text-muted underline"
                    >
                      حذف کد {appliedCoupon.code}
                    </button>
                  ) : null}
                  {couponError ? <p className="text-xs text-red-400">{couponError}</p> : null}
                  {couponNotice ? <p className="text-xs text-cyan-300">{couponNotice}</p> : null}
                </div>

                <div className="flex items-center justify-between text-sm">
                  <span className="text-muted">جمع سفارش</span>

                  <span className="font-medium text-foreground">
                    {formatToman(subtotal)}
                  </span>
                </div>

                {discountAmount > 0 ? (
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-muted">تخفیف</span>
                    <span className="font-medium text-cyan-300">
                      {formatToman(discountAmount)}
                    </span>
                  </div>
                ) : null}

                <div className="flex items-center justify-between text-sm">
                  <span className="text-muted">هزینه ارسال</span>

                  <span className="text-xs text-muted">
                    محاسبه و اعلام توسط فروشگاه
                  </span>
                </div>

                <div className="h-px bg-border" />

                <div>
                  <div className="flex items-center justify-between gap-3">
                    <span className="font-bold text-foreground">
                      مبلغ قابل پرداخت
                    </span>

                    <span className="text-xl font-black text-cyan-400">
                      {formatToman(payable)}
                    </span>
                  </div>

                  <p className="mt-2 text-left text-[10px] text-muted">
                    مبلغ نهایی بر اساس قیمت محصولات سبد خرید
                  </p>
                </div>
              </div>
            </section>

            {/* Trust */}

            <div className="space-y-3 rounded-2xl border border-border bg-card/40 p-4">
              <div className="flex items-center gap-3">
                <ShieldCheck className="h-5 w-5 text-cyan-400" />

                <p className="text-xs font-medium text-foreground">
                  اطلاعات شما با امنیت پردازش می‌شود.
                </p>
              </div>

              <div className="flex items-center gap-3">
                <Package className="h-5 w-5 text-cyan-400" />

                <p className="text-xs font-medium text-foreground">
                  سفارش پس از ثبت برای آماده‌سازی ارسال می‌شود.
                </p>
              </div>
            </div>

            {/* Desktop Submit */}

            <div className="hidden lg:block">
              <button
                type="submit"
                disabled={isProcessing || modalOpen}
                aria-busy={isProcessing}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-cyan-500 py-4 text-sm font-black text-black shadow-lg shadow-cyan-500/10 transition hover:bg-cyan-400 disabled:cursor-not-allowed disabled:opacity-50"
              >
                <PendingButtonLabel
                  pending={isProcessing}
                  pendingLabel="در حال پردازش..."
                  idle={
                    isCardToCard
                      ? "ثبت سفارش و ارسال رسید"
                      : "پرداخت و ثبت سفارش"
                  }
                />

                {!isProcessing && <ChevronLeft className="h-4 w-4" />}
              </button>

              <p className="mt-3 text-center text-[10px] leading-5 text-muted">
                با ثبت سفارش، اطلاعات ارسال و سفارش شما ثبت خواهد شد.
              </p>
            </div>
          </aside>
        </div>

        {/* Mobile Submit */}

        <div className="lg:hidden">
          <DockableAction>
            <button
              type="submit"
              disabled={isProcessing || modalOpen}
              aria-busy={isProcessing}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-cyan-500 py-3.5 text-sm font-black text-black shadow-lg shadow-cyan-500/10 transition hover:bg-cyan-400 disabled:opacity-50"
            >
              <PendingButtonLabel
                pending={isProcessing}
                pendingLabel="در حال پردازش..."
                idle={
                  isCardToCard ? "ثبت سفارش و ارسال رسید" : "پرداخت و ثبت سفارش"
                }
              />

              {!isProcessing && <ChevronLeft className="h-4 w-4" />}
            </button>
          </DockableAction>
        </div>
      </form>

      <PhoneVerificationModal {...modalProps} />
    </main>
  );
}

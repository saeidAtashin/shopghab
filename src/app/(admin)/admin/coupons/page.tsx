import AdminShell from "@/app/components/admin/AdminShell";
import CouponsForm from "@/app/components/admin/CouponsForm";
import { readCoupons } from "@/lib/coupons/store";

export const dynamic = "force-dynamic";

export default function AdminCouponsPage() {
  return (
    <AdminShell
      title="تخفیف‌ها"
      description="کد تخفیف بسازید؛ مشتری در تسویه کارت‌به‌کارت آن را وارد می‌کند. نمونه: FIRST10 برای اولین سفارش، یا کد خرید دو قاب."
    >
      <CouponsForm initial={readCoupons()} />
    </AdminShell>
  );
}

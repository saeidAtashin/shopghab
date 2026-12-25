import AdminShell from "@/app/components/admin/AdminShell";
import HighlightsForm from "@/app/components/admin/HighlightsForm";
import { readCatalog } from "@/lib/catalog/store";
import { highlightAdminChoices } from "@/lib/highlights/links";
import { readHighlights } from "@/lib/highlights/store";

export const dynamic = "force-dynamic";

export default function AdminHighlightsPage() {
  const catalog = readCatalog();
  return (
    <AdminShell
      title="هایلایت‌ها"
      description="کاور، عکس یا ویدیو، ترتیب، و لینک هر استوری به طرح موبایل یا صفحه داخلی."
    >
      <HighlightsForm initial={readHighlights()} choices={highlightAdminChoices(catalog)} />
    </AdminShell>
  );
}

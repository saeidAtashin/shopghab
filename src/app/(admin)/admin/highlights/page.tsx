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
      description="کاور، اسلاید عکس یا ویدیو یا بنر، ترتیب و لینک هر استوری صفحهٔ اصلی."
    >
      <HighlightsForm initial={readHighlights()} choices={highlightAdminChoices(catalog)} />
    </AdminShell>
  );
}

import AdminShell from "@/app/components/admin/AdminShell";
import AlbumCdEditorScreen from "@/app/components/admin/AlbumCdEditorScreen";

export default function NewAlbumCdPage() {
  return (
    <AdminShell title="محصول جدید آلبوم سی‌دی" description="محصول جدید به‌صورت پیش‌نویس ذخیره می‌شود مگر وضعیت را تغییر دهید">
      <AlbumCdEditorScreen />
    </AdminShell>
  );
}

import AdminShell from "@/app/components/admin/AdminShell";
import AlbumCdAdminList from "@/app/components/admin/AlbumCdAdminList";

export default function AdminAlbumCdPage() {
  return (
    <AdminShell title="آلبوم سی‌دی" description="ثبت، ویرایش و انتشار محصولات سی‌دی و دی‌وی‌دی با قاب و پوستر">
      <AlbumCdAdminList />
    </AdminShell>
  );
}

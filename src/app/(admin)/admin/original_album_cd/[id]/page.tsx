import AdminShell from "@/app/components/admin/AdminShell";
import AlbumCdEditorScreen from "@/app/components/admin/AlbumCdEditorScreen";

type Props = { params: Promise<{ id: string }> };

export default async function EditAlbumCdPage({ params }: Props) {
  const { id } = await params;
  return (
    <AdminShell title="ویرایش آلبوم سی‌دی">
      <AlbumCdEditorScreen id={id} />
    </AdminShell>
  );
}

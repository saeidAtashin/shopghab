"use client";

import { useEffect, useState } from "react";

import { adminJson } from "@/app/components/admin/AdminShell";
import AlbumCdEditorForm from "@/app/components/admin/AlbumCdEditorForm";
import type { AlbumCdProduct } from "@/lib/original-album-cd/schema";

export default function AlbumCdEditorScreen({ id }: { id?: string }) {
  const [product, setProduct] = useState<AlbumCdProduct | undefined>();
  const [loading, setLoading] = useState(Boolean(id));
  const [error, setError] = useState("");

  useEffect(() => {
    if (!id) return;
    let active = true;
    void adminJson<{ product: AlbumCdProduct }>(`/api/admin/original-album-cd/${id}`)
      .then((body) => {
        if (active) setProduct(body.product);
      })
      .catch((reason: unknown) => {
        if (active) setError(reason instanceof Error ? reason.message : "بارگذاری فرم انجام نشد");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [id]);

  if (loading) return <p className="text-muted">در حال بارگذاری فرم...</p>;
  if (error) return <p className="text-red-300">{error}</p>;
  return <AlbumCdEditorForm product={product} />;
}

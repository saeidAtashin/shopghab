"use client";

import { useCallback, useEffect, useState } from "react";

import {
  SAVED_DESIGNS_EVENT,
  readSavedDesigns,
  removeSavedDesign,
  toggleFavorite as toggleStoredFavorite,
  type SavedDesign,
  type SavedDesignInput,
} from "@/lib/shop/saved-designs";

export function useSavedDesigns(phone?: string | null) {
  const [favorites, setFavorites] = useState<SavedDesign[]>([]);
  const [recent, setRecent] = useState<SavedDesign[]>([]);

  const reload = useCallback(() => {
    setFavorites(readSavedDesigns("favorites", phone));
    setRecent(readSavedDesigns("recent", phone));
  }, [phone]);

  useEffect(() => {
    reload();
    const onChange = () => reload();
    window.addEventListener(SAVED_DESIGNS_EVENT, onChange);
    window.addEventListener("storage", onChange);
    return () => {
      window.removeEventListener(SAVED_DESIGNS_EVENT, onChange);
      window.removeEventListener("storage", onChange);
    };
  }, [reload]);

  const toggleFavorite = useCallback(
    (input: SavedDesignInput) => toggleStoredFavorite(phone, input),
    [phone],
  );

  const removeFavorite = useCallback(
    (slug: string) => removeSavedDesign("favorites", phone, slug),
    [phone],
  );

  const removeRecent = useCallback(
    (slug: string) => removeSavedDesign("recent", phone, slug),
    [phone],
  );

  return { favorites, recent, toggleFavorite, removeFavorite, removeRecent };
}

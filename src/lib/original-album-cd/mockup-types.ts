import type { OverlayBlend, Point } from "@/lib/mockups/types";

export type AlbumCdSlotId = "cover" | "cd" | "side";

export type AlbumCdPreparedSlot = {
  id: AlbumCdSlotId;
  name: string;
  width: number;
  height: number;
  quad: [Point, Point, Point, Point];
  maskPath: string;
};

export type AlbumCdPreparedPlate = {
  path: string;
  blend: OverlayBlend;
};

export type AlbumCdPreparedItem =
  | { type: "plate"; plate: AlbumCdPreparedPlate }
  | { type: "slot"; slotId: AlbumCdSlotId };

export type AlbumCdPreparedTemplate = {
  id: string;
  name: string;
  sourceFolder: string;
  psdFile: string;
  width: number;
  height: number;
  version: string;
  slots: AlbumCdPreparedSlot[];
  stack: AlbumCdPreparedItem[];
};

export const ALBUM_CD_TEMPLATE_FOLDERS = [
  "Cd_Jewel_Case_1",
  "Cd_Jewel_Case_2",
  "Cd_Jewel_Case_3",
  "Cd_Jewel_Case_4",
  "Cd_Jewel_Case_5",
] as const;

export function albumCdTemplateId(folder: string): string {
  return folder.trim().toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
}

export function albumCdSlotId(name: string): AlbumCdSlotId | null {
  const value = name.trim().toLowerCase();
  if (value === "cover" || value === "back cover") return "cover";
  if (value === "cd") return "cd";
  if (value === "side") return "side";
  return null;
}

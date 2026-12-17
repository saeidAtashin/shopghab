import "server-only";

import { existsSync, mkdirSync, readFileSync, readdirSync, renameSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";

import { publicRoot, resolveInside } from "@/lib/mockups/paths";

import { referencedHighlightPaths } from "./links";
import {
  EMPTY_HIGHLIGHTS,
  highlightsDocumentSchema,
  parseHighlights,
  type HighlightDocument,
} from "./schema";

export function highlightsPath(): string {
  return join(process.cwd(), "data", "highlights.json");
}

export function readHighlights(): HighlightDocument {
  const file = highlightsPath();
  if (!existsSync(file)) return structuredClone(EMPTY_HIGHLIGHTS);
  try {
    return parseHighlights(JSON.parse(readFileSync(file, "utf8")));
  } catch {
    return structuredClone(EMPTY_HIGHLIGHTS);
  }
}

export function writeHighlights(input: HighlightDocument): HighlightDocument {
  const validated = highlightsDocumentSchema.parse(input);
  const file = highlightsPath();
  mkdirSync(dirname(file), { recursive: true });
  const tmp = `${file}.${process.pid}.tmp`;
  writeFileSync(tmp, `${JSON.stringify(validated, null, 2)}\n`, "utf8");
  renameSync(tmp, file);
  return validated;
}

export function highlightFileExists(publicPath: string): boolean {
  if (!isHighlightPublicPath(publicPath)) return false;
  try {
    return existsSync(resolveInside(publicRoot(), publicPath.slice(1)));
  } catch {
    return false;
  }
}

export function removeUnreferencedHighlightMedia(doc: HighlightDocument): void {
  const root = highlightMediaRoot();
  if (!existsSync(root)) return;
  const referenced = referencedHighlightPaths(doc);
  for (const name of readdirSync(root)) {
    const publicPath = `/highlights/${name}`;
    if (referenced.has(publicPath) || !isHighlightPublicPath(publicPath)) continue;
    try {
      rmSync(resolveInside(root, name), { force: true });
    } catch {
      // The file may already be gone.
    }
  }
}

export function highlightMediaRoot(): string {
  return resolveInside(publicRoot(), "highlights");
}

function isHighlightPublicPath(publicPath: string): boolean {
  return /^\/highlights\/[a-z0-9]+(?:[_-][a-z0-9]+)*\.(webp|mp4|webm)$/.test(publicPath);
}

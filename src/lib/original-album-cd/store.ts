import {
  copyFileSync,
  existsSync,
  mkdirSync,
  readFileSync,
  renameSync,
  statSync,
  unlinkSync,
  writeFileSync,
} from "node:fs";
import { dirname, join } from "node:path";

import { emptyAlbumCdCatalog } from "./logic";
import { parseAlbumCdCatalog, type AlbumCdCatalog } from "./schema";

type CacheEntry = {
  mtimeMs: number;
  catalog: AlbumCdCatalog;
};

let cache: CacheEntry | null = null;
let queue: Promise<unknown> = Promise.resolve();

export function albumCdCatalogFilePath(): string {
  return join(process.cwd(), "data", "original-album-cd-catalog.json");
}

function withLock<T>(fn: () => T): Promise<T> {
  const run = queue.then(fn, fn);
  queue = run.then(
    () => undefined,
    () => undefined,
  );
  return run;
}

function wait(ms: number): void {
  const until = Date.now() + ms;
  while (Date.now() < until) {
    // Short pause so Windows/OneDrive can release a file handle before a rename.
  }
}

function isRetryableFsError(error: unknown): boolean {
  if (!error || typeof error !== "object" || !("code" in error)) return false;
  const code = String((error as { code?: unknown }).code);
  return code === "EPERM" || code === "EBUSY" || code === "EACCES";
}

function replaceFile(from: string, to: string): void {
  let last: unknown;
  for (let attempt = 0; attempt < 8; attempt += 1) {
    try {
      renameSync(from, to);
      return;
    } catch (error) {
      last = error;
      try {
        copyFileSync(from, to);
        try {
          unlinkSync(from);
        } catch (unlinkError) {
          if (!isRetryableFsError(unlinkError)) throw unlinkError;
        }
        return;
      } catch (copyError) {
        last = copyError;
        if (!isRetryableFsError(copyError) && !isRetryableFsError(error)) throw copyError;
        wait(40 * (attempt + 1));
      }
    }
  }
  throw last;
}

function writeJsonAtomic(file: string, contents: string): void {
  mkdirSync(dirname(file), { recursive: true });
  const tmp = `${file}.${process.pid}.tmp`;
  writeFileSync(tmp, contents, "utf8");
  try {
    replaceFile(tmp, file);
  } catch (error) {
    try {
      if (existsSync(tmp)) unlinkSync(tmp);
    } catch {
      // Keep the original write error.
    }
    throw error;
  }
}

export function readAlbumCdCatalog(): AlbumCdCatalog {
  const file = albumCdCatalogFilePath();
  if (!existsSync(file)) return emptyAlbumCdCatalog();
  try {
    const stat = statSync(file);
    if (cache && cache.mtimeMs === stat.mtimeMs) {
      return structuredClone(cache.catalog);
    }
    const parsed = parseAlbumCdCatalog(JSON.parse(readFileSync(file, "utf8")));
    cache = { mtimeMs: stat.mtimeMs, catalog: parsed };
    return structuredClone(parsed);
  } catch (error) {
    console.error("Original album CD catalog is unreadable.");
    console.error(error instanceof Error ? error.message : error);
    return emptyAlbumCdCatalog();
  }
}

function writeAlbumCdCatalogSync(catalog: AlbumCdCatalog): void {
  const validated = parseAlbumCdCatalog(catalog);
  const file = albumCdCatalogFilePath();
  writeJsonAtomic(file, `${JSON.stringify(validated, null, 2)}\n`);
  const stat = statSync(file);
  cache = { mtimeMs: stat.mtimeMs, catalog: validated };
}

export function mutateAlbumCdCatalog<T>(
  fn: (catalog: AlbumCdCatalog) => { catalog: AlbumCdCatalog; result: T },
): Promise<T> {
  return withLock(() => {
    const current = readAlbumCdCatalog();
    const { catalog, result } = fn(current);
    writeAlbumCdCatalogSync(catalog);
    return result;
  });
}

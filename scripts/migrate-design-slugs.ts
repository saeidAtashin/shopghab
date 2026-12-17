import { migrateStockDesignSlugs } from "../src/lib/catalog/logic";
import { readCatalog, writeCatalog } from "../src/lib/catalog/store";

async function main(): Promise<void> {
  const now = new Date().toISOString();
  const catalog = readCatalog();
  const changed = migrateStockDesignSlugs(catalog, now);
  if (changed > 0) await writeCatalog(catalog);
  console.log(`Rewrote ${changed} published stock/hash design slugs.`);
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});

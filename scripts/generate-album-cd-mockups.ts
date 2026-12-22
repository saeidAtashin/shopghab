import { generateAlbumCdMockups } from "../src/lib/original-album-cd/mockup-generate";

function argument(name: string): string | undefined {
  const prefix = `--${name}=`;
  const hit = process.argv.find((item) => item.startsWith(prefix));
  return hit ? hit.slice(prefix.length) : undefined;
}

async function main(): Promise<void> {
  const design = argument("design");
  const limit = argument("limit");
  const all = process.argv.includes("--all");
  const draft = process.argv.includes("--draft");
  if (!design && !all && !limit) {
    console.error("Usage: npm run mockups:generate-cd -- --design=<slug>");
    console.error("       npm run mockups:generate-cd -- --limit=5");
    console.error("       npm run mockups:generate-cd -- --all");
    process.exit(1);
  }

  const report = await generateAlbumCdMockups({
    slugs: design ? [design] : undefined,
    all,
    missing: !all && !design,
    limit: limit ? Number(limit) : undefined,
    publish: !draft,
  });
  console.log(
    `Album CD mockups: ${report.designs} design(s), ${report.written} image(s), ${report.skipped} skipped, ${report.errors.length} error(s).`,
  );
  for (const error of report.errors) console.error(`${error.slug}: ${error.error}`);
}

void main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
});

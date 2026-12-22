import { prepareAllAlbumCdTemplates } from "../src/lib/original-album-cd/mockup-prepare";

async function main(): Promise<void> {
  const prepared = await prepareAllAlbumCdTemplates();
  if (prepared.length === 0) {
    console.log("No CD jewel-case PSD folders were found in original-album-cd-source.");
    return;
  }
  for (const template of prepared) {
    console.log(
      `${template.sourceFolder}: ${template.id} ${template.width}x${template.height} slots=${template.slots.map((slot) => slot.id).join(",")}`,
    );
  }
  console.log(`Prepared ${prepared.length} album CD mockup template(s).`);
}

void main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
});

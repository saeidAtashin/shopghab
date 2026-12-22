# Original album CD sources

Place print masters for the hidden album-CD product line here. These files are not phone-case designs and not phone-case mockup templates.

Do **not** put them in `designed-source/` or `mockup-templates/psd/`. Those folders feed the phone-case catalog and mockup pipeline.

## Folder layout

One subfolder per product. The folder name becomes the source key.

```text
original-album-cd-source/
  product-name/
    original.psd
    original.jpg
    sample.psd
    sample.jpg
```

- `original.psd` / `original.jpg` — flat print artwork (poster, disc, case, insert).
- `sample.psd` / `sample.jpg` — finished product photo.
- If you only have a sample JPG, `sample.jpg` is enough.
- PSD files stay local. The importer converts JPG/PNG/WebP companions; it does not open PSD files.

## Import

```bash
npm run convert:original-album-cd
```

Outputs go to `public/original-album-cd/`. New products are registered as drafts in `data/original-album-cd-catalog.json`. Later imports add new folders as drafts and keep titles, prices, SEO, and publication status already saved in that catalog.

Admin edits belong in `/admin/original_album_cd`, not in this folder.

**Do not commit PSD/JPG originals.** Only converted assets in `public/original-album-cd/` and the catalog JSON belong in git.

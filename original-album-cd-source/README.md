# Original album CD sources

This folder holds two kinds of files for the hidden album-CD line:

1. Jewel-case mockup templates (`Cd_Jewel_Case_*/*.psd`)
2. Optional print/sample product folders with `sample.jpg` or `original.jpg`

Do **not** put these files in `designed-source/` or `mockup-templates/psd/`. Those folders feed the phone-case catalog and phone mockup pipeline.

## Jewel-case mockups

The added Free CD Jewel Case PSDs are mockup templates, not finished products. Each PSD has Smart Objects named Cover / Back cover, CD, and Side.

Prepare the templates locally:

```bash
npm run mockups:prepare-cd
```

Then place published phone-case designs onto those templates:

```bash
npm run mockups:generate-cd -- --design=aban
npm run mockups:generate-cd -- --limit=5
npm run mockups:generate-cd -- --all
```

Outputs go to `public/original-album-cd/mockups/{designSlug}/`. Admin can also generate from `/admin/original_album_cd`.

Prepared stacks stay in `original-album-cd-source/prepared/` and are not served.

## Print product folders

One subfolder per product. The folder name becomes the source key.

```text
original-album-cd-source/
  product-name/
    original.psd
    original.jpg
    sample.psd
    sample.jpg
```

```bash
npm run convert:original-album-cd
```

Admin edits belong in `/admin/original_album_cd`.

**Do not commit PSD/JPG originals.** Converted assets in `public/original-album-cd/` and the catalog JSON belong in git.

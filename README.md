# Shopghab

Next.js storefront for [shopghab.ir](https://shopghab.ir) — custom and predesigned phone cases (print-site base).

## Local development

```bash
cp .env.example .env
# set NEXT_PUBLIC_SITE_URL, API_BASE_URL, NEXT_PUBLIC_API_TENANT_ID, admin credentials

npm install
npm run dev
```

App: http://localhost:3000

## Production deploy (shopghab.ir)

Pushes to `main` run [`.github/workflows/deploy-shopghab.yml`](.github/workflows/deploy-shopghab.yml): build on Actions and publish the Next.js output on the `deploy-latest` release. The VPS pulls that release; Actions does not SSH in.

See [`deploy/README.md`](deploy/README.md) for the one-time updater install, nginx, and bootstrap.

Design names and images: commit `data/design-catalog.json` (and new files under `public/designed/`) then push `main`. On deploy, matched catalog rows on the VPS are updated from git. See **Changing designs** in [`deploy/README.md`](deploy/README.md).

Do **not** commit `.env` or live secrets.


<!-- 

==========

نوار ابزار بالای صفحه ادیتور رو تک خطی کن که دو سطر نشه، اگر لازم بود اسکرول بخوره.

یه گزینه تغییر رنگ پس زمینه اضافه بشه، و بتونه کالر پیکر هم داشته باشه از توی طرح هم رنگ انتخاب کنه با یه حالت زوم مناسب حرفه ای. همچنین بتونه از پترن ها هم استفاده کنه به عنوان بک گراند.
==========
اضافه شدن بخش طراحی اختصاصی شاپ قاب
==========
while scrolling for each time that is fetching new designs, should show a list of پرفروش ترین/ پربازدیدترین / یا 4 تا از یکی از کتگوری ها یا فیلتر ها رو نمایش بده به شکل   -->
<!-- 
.
-->

import assert from "node:assert/strict";
import test from "node:test";

import { cartLineLookupSlugs, productIdMatchingSlug } from "./product-type";

test("ready lines look up the case slug before the phone model", () => {
  assert.deepEqual(
    cartLineLookupSlugs({ kind: "ready", productId: "ready-001", qty: 1 }),
    ["galaxy-s24-ultra-space-nebula", "galaxy-s24-ultra"],
  );
});

test("catalog and custom lines use their own slugs", () => {
  assert.deepEqual(
    cartLineLookupSlugs({
      kind: "catalog",
      templateSlug: "nebula",
      previewUrl: "/designed/nebula.png",
      qty: 1,
      unitPrice: 1,
      title: "سحابی",
      brandSlug: "apple",
      modelSlug: "iphone-15",
      caseTypeSlug: "clear",
    }),
    ["nebula", "iphone-15"],
  );
  assert.deepEqual(
    cartLineLookupSlugs({
      kind: "custom",
      designId: "d1",
      previewUrl: "/preview.png",
      qty: 1,
      unitPrice: 1,
      title: "قاب من",
      brandSlug: "apple",
      modelSlug: "iphone-15",
      caseTypeSlug: "clear",
    }),
    ["iphone-15"],
  );
});

test("product lookup reads the wrapped results list", () => {
  const payload = {
    message: "Instances listed successfully",
    data: {
      results: [
        { id: 12, slug: "iphone-15", name: "قاب" },
        { id: 13, slug: "other" },
      ],
    },
  };
  assert.equal(productIdMatchingSlug(payload, "iphone-15"), 12);
  assert.equal(productIdMatchingSlug(payload, "missing"), null);
  assert.equal(productIdMatchingSlug({ id: 7, slug: "iphone-15" }, "iPhone-15"), 7);
});

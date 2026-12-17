import assert from "node:assert/strict";
import test from "node:test";

import { listedPaymentMethodId, parseListedPaymentMethods } from "./digipay";

test("torob aliases match code or slug", () => {
  const methods = parseListedPaymentMethods({
    data: {
      results: [
        { id: 4, slug: "torob_pay", title: "ترب‌پی" },
        { id: 2, code: "zarinpal" },
        { id: "9", slug: "torob-pay" },
      ],
    },
  });

  assert.equal(listedPaymentMethodId(methods, "torobpay"), 4);
  assert.equal(listedPaymentMethodId(methods, "zarinpal"), 2);
  assert.equal(
    listedPaymentMethodId(
      parseListedPaymentMethods([{ id: 9, code: "torob-pay" }]),
      "torobpay",
    ),
    9,
  );
});

test("missing torob code stays unresolved", () => {
  const methods = parseListedPaymentMethods({
    message: "ok",
    data: [{ id: 1, code: "zarinpal" }],
  });
  assert.equal(listedPaymentMethodId(methods, "torobpay"), null);
});

import assert from "node:assert/strict";
import test from "node:test";

import { parseShopOrderResponse } from "./api";
import {
  findPlaceId,
  parseNamedPlaces,
  readCreatedAddressId,
  readFirstDeliveryMethodId,
  readMatchingAddressId,
  splitBuyerName,
} from "./checkout-delivery";
import { readDraftOrderId } from "./server-cart";

test("shop order reads gateway url from nested data", () => {
  const order = parseShopOrderResponse({
    message: "انتقال به درگاه پرداخت",
    data: {
      order_id: 18,
      tracking_code: 1042,
      amount: 250000,
      payment_url: "https://payment.zarinpal.com/pg/StartPay/A1",
    },
  });

  assert.equal(order.orderId, "18");
  assert.equal(order.orderCode, "1042");
  assert.equal(order.amount, 250000);
  assert.equal(order.paymentUrl, "https://payment.zarinpal.com/pg/StartPay/A1");
});

test("draft cart id comes from data.id", () => {
  assert.equal(
    readDraftOrderId({
      message: "ok",
      data: { id: 44, items: [{ id: 1 }] },
    }),
    44,
  );
  assert.equal(readDraftOrderId({ items: [] }), null);
});

test("province and city names match after arabic letter normalization", () => {
  const places = parseNamedPlaces({
    data: { results: [{ id: 8, name: "تهران" }, { id: 3, name: "البرز" }] },
  });
  assert.equal(findPlaceId(places, "تهران"), 8);
  assert.equal(findPlaceId(places, "البرز "), 3);
  assert.equal(findPlaceId([{ id: 1, name: "كرج" }], "کرج"), 1);
  assert.equal(findPlaceId(places, "شیراز"), null);
});

test("address id falls back to the newest matching saved address", () => {
  assert.equal(readCreatedAddressId({ data: { city: 3, postal_code: "1234567890" } }), null);
  assert.equal(
    readMatchingAddressId(
      {
        data: {
          results: [
            { id: 2, postal_code: "1234567890", city: { id: 3, name: "کرج" } },
            { id: 9, postal_code: "1234567890", city: { id: 3, name: "کرج" } },
            { id: 11, postal_code: "0000000000", city: { id: 3, name: "کرج" } },
          ],
        },
      },
      "1234567890",
      3,
    ),
    9,
  );
});

test("first delivery method id is taken from the list", () => {
  assert.equal(
    readFirstDeliveryMethodId({
      data: {
        results: [
          { id: 5, name: "پست", delivery_time: "۳ روز", cost: 40000 },
          { id: 6, name: "پیک", delivery_time: "۱ روز", cost: 0 },
        ],
      },
    }),
    5,
  );
  assert.equal(
    readFirstDeliveryMethodId({
      message: "Instances listed successfully",
      results: [{ id: 2, name: "پست" }],
      data: [{ id: 2, name: "پست" }],
    }),
    2,
  );
  assert.equal(readFirstDeliveryMethodId({ data: { results: [] } }), null);
});

test("buyer name splits into first and last", () => {
  assert.deepEqual(splitBuyerName("سعید آتشین"), {
    firstName: "سعید",
    lastName: "آتشین",
  });
  assert.deepEqual(splitBuyerName("سعید"), {
    firstName: "سعید",
    lastName: "سعید",
  });
});

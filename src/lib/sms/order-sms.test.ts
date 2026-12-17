import assert from "node:assert/strict";
import test from "node:test";

import {
  buildOrderSmsRequests,
  clipSmsValue,
  formatSmsAmount,
  ORDER_SMS_ADMIN_PATTERN,
  ORDER_SMS_CUSTOMER_PATTERN,
  resolveOrderSmsConfig,
  SMS_PARAM_MAX,
} from "./order-sms";

const notice = {
  orderCode: "SGAB12CD",
  amount: 250000.4,
  name: "سعید آتشین",
  phone: "09121234567",
};

test("amount is a rounded number without the toman label", () => {
  assert.equal(formatSmsAmount(250000.6), "250001");
  assert.equal(formatSmsAmount(-4), "0");
  assert.equal(formatSmsAmount(Number.NaN), "0");
});

test("clips each pattern value to 40 characters", () => {
  assert.equal(clipSmsValue(`  ${"ن".repeat(50)}  `).length, SMS_PARAM_MAX);
});

test("builds customer and admin pattern requests", () => {
  const requests = buildOrderSmsRequests(notice, {
    customerPattern: ORDER_SMS_CUSTOMER_PATTERN,
    adminPattern: ORDER_SMS_ADMIN_PATTERN,
    adminMobile: "09368165125",
  });

  assert.deepEqual(requests, [
    {
      mobile: "09121234567",
      templateId: ORDER_SMS_CUSTOMER_PATTERN,
      parameters: [
        { name: "code", value: "SGAB12CD" },
        { name: "amount", value: "250000" },
      ],
    },
    {
      mobile: "09368165125",
      templateId: ORDER_SMS_ADMIN_PATTERN,
      parameters: [
        { name: "code", value: "SGAB12CD" },
        { name: "amount", value: "250000" },
        { name: "name", value: "سعید آتشین" },
        { name: "mobile", value: "09121234567" },
      ],
    },
  ]);
});

test("skips the admin message when the shop mobile is missing", () => {
  const requests = buildOrderSmsRequests(notice, {
    customerPattern: ORDER_SMS_CUSTOMER_PATTERN,
    adminPattern: ORDER_SMS_ADMIN_PATTERN,
    adminMobile: null,
  });
  assert.equal(requests.length, 1);
  assert.equal(requests[0]?.templateId, ORDER_SMS_CUSTOMER_PATTERN);
});

test("does not send when the API key is empty and defaults the approved patterns", () => {
  assert.equal(resolveOrderSmsConfig({ SMS_IR_API_KEY: "  " }), null);

  const config = resolveOrderSmsConfig({ SMS_IR_API_KEY: "test-key" });
  assert.equal(config?.customerPattern, ORDER_SMS_CUSTOMER_PATTERN);
  assert.equal(config?.adminPattern, ORDER_SMS_ADMIN_PATTERN);
  assert.equal(config?.adminMobile, "09368165125");
});

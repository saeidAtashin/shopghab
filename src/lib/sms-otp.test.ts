import assert from "node:assert/strict";
import test from "node:test";

import { smsOtpCodeFromCredential } from "./sms-otp";

function credential(code: unknown): Credential {
  return { code } as unknown as Credential;
}

test("reads a 4-digit SMS code", () => {
  assert.equal(smsOtpCodeFromCredential(credential("4821")), "4821");
});

test("strips non-digits and rejects the wrong length", () => {
  assert.equal(smsOtpCodeFromCredential(credential("48-21")), "4821");
  assert.equal(smsOtpCodeFromCredential(credential("482")), null);
  assert.equal(smsOtpCodeFromCredential(credential("48215")), null);
  assert.equal(smsOtpCodeFromCredential(credential(4821)), null);
  assert.equal(smsOtpCodeFromCredential(null), null);
});

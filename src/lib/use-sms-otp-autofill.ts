"use client";

import { useEffect, useRef } from "react";

import { smsOtpCodeFromCredential, supportsSmsOtp } from "@/lib/sms-otp";

type SmsOtpCredentialRequest = CredentialRequestOptions & {
  otp: { transport: ["sms"] };
};

export function useSmsOtpAutofill(
  enabled: boolean,
  onCode: (code: string) => void,
): void {
  const onCodeRef = useRef(onCode);
  onCodeRef.current = onCode;

  useEffect(() => {
    if (!enabled || !supportsSmsOtp()) return;

    const controller = new AbortController();
    const request: SmsOtpCredentialRequest = {
      otp: { transport: ["sms"] },
      signal: controller.signal,
    };

    void navigator.credentials
      .get(request)
      .then((credential) => {
        if (controller.signal.aborted) return;
        const code = smsOtpCodeFromCredential(credential);
        if (!code) return;
        onCodeRef.current(code);
      })
      .catch((error: unknown) => {
        if (error instanceof DOMException && error.name === "AbortError") return;
      });

    return () => controller.abort();
  }, [enabled]);
}

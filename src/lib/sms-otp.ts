import { OTP_LENGTH } from "@/lib/otp-digits";

type SmsOtpCredential = Credential & { code?: unknown };

export function smsOtpCodeFromCredential(credential: Credential | null): string | null {
  if (!credential || !("code" in credential)) return null;

  const raw = (credential as SmsOtpCredential).code;
  if (typeof raw !== "string") return null;

  const code = raw.replace(/\D/g, "");
  return code.length === OTP_LENGTH ? code : null;
}

export function supportsSmsOtp(): boolean {
  return (
    typeof window !== "undefined" &&
    "OTPCredential" in window &&
    typeof navigator.credentials?.get === "function"
  );
}

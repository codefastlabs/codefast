import { InputOTP, InputOTPGroup, InputOTPSlot, REGEXP_ONLY_DIGITS } from "@codefast/ui/input-otp";
import { useState } from "react";

export default function InputOtpControlled() {
  const [code, setCode] = useState("");
  const [submitted, setSubmitted] = useState<string | undefined>();

  return (
    <div className="flex flex-col gap-3">
      <InputOTP
        aria-label="Verification code"
        maxLength={4}
        pattern={REGEXP_ONLY_DIGITS}
        value={code}
        onChange={(value) => {
          setCode(value);
          setSubmitted(undefined);
        }}
        onComplete={(value: string) => {
          setSubmitted(value);
        }}
      >
        <InputOTPGroup>
          <InputOTPSlot index={0} />
          <InputOTPSlot index={1} />
          <InputOTPSlot index={2} />
          <InputOTPSlot index={3} />
        </InputOTPGroup>
      </InputOTP>
      <p aria-live="polite" className="text-sm text-muted-foreground">
        {submitted === undefined ? "Enter the 4-digit code we sent you." : `Checking ${submitted}…`}
      </p>
    </div>
  );
}

import { REGEXP_ONLY_DIGITS } from "@codefast/ui/input-otp";
import { InputOTP, InputOTPGroup, InputOTPSlot } from "@codefast/ui/input-otp";

export function InputOTPFourDigits() {
  return (
    <InputOTP aria-label="One-time password" maxLength={4} pattern={REGEXP_ONLY_DIGITS}>
      <InputOTPGroup>
        <InputOTPSlot index={0} />
        <InputOTPSlot index={1} />
        <InputOTPSlot index={2} />
        <InputOTPSlot index={3} />
      </InputOTPGroup>
    </InputOTP>
  );
}

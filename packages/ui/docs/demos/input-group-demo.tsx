// #region usage
import { InputGroup, InputGroupAddon, InputGroupInput, InputGroupText } from "@codefast/ui/input-group";
import { MailIcon } from "lucide-react";
// #endregion

export default function InputGroupDemo() {
  return (
    // #region usage
    <InputGroup className="w-72">
      <InputGroupAddon>
        <MailIcon />
      </InputGroupAddon>
      <InputGroupInput aria-label="Email username" placeholder="ada.lovelace" />
      <InputGroupAddon align="inline-end">
        <InputGroupText>@example.com</InputGroupText>
      </InputGroupAddon>
    </InputGroup>
    // #endregion
  );
}

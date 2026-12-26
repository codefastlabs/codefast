import { Button } from "@codefast/ui/button";
import { ButtonGroup } from "@codefast/ui/button-group";
import { Input } from "@codefast/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@codefast/ui/select";
import { useState } from "react";

const CURRENCIES = ["USD", "EUR", "GBP"];

export default function ButtonGroupSelect() {
  const [currency, setCurrency] = useState("USD");

  return (
    <ButtonGroup aria-label="Send money" className="w-72">
      <Select value={currency} onValueChange={setCurrency}>
        <SelectTrigger aria-label="Currency">
          <SelectValue>{currency}</SelectValue>
        </SelectTrigger>
        <SelectContent>
          {CURRENCIES.map((code) => (
            <SelectItem key={code} value={code}>
              {code}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      <Input aria-label="Amount" inputMode="decimal" placeholder="10.00" />
      <Button variant="outline">Send</Button>
    </ButtonGroup>
  );
}

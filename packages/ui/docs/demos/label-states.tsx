import { Label } from "@codefast/ui/label";
import { Radio } from "@codefast/ui/radio";
import { Switch } from "@codefast/ui/switch";
import { useId } from "react";

export default function LabelStates() {
  const id = useId();
  const switchId = `${id}-switch`;
  const radioId = `${id}-radio`;

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center gap-2">
        <Switch disabled id={switchId} />
        <Label htmlFor={switchId}>Airplane mode</Label>
      </div>
      <div className="flex items-center gap-2">
        <Radio aria-invalid id={radioId} name={`${id}-plan`} value="team" />
        <Label htmlFor={radioId}>Team plan</Label>
      </div>
    </div>
  );
}

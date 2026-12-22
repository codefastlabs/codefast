import { Label } from "@codefast/ui/label";
import { Switch } from "@codefast/ui/switch";
import { useId } from "react";

export default function SwitchSizes() {
  const id = useId();

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center gap-2">
        <Switch defaultChecked id={`${id}-default`} />
        <Label htmlFor={`${id}-default`}>Default</Label>
      </div>
      <div className="flex items-center gap-2">
        <Switch defaultChecked id={`${id}-sm`} size="sm" />
        <Label htmlFor={`${id}-sm`}>Small</Label>
      </div>
    </div>
  );
}

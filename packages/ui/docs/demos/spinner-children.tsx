import { Button } from "@codefast/ui/button";
import { Spinner } from "@codefast/ui/spinner";
import { useState } from "react";

export default function SpinnerChildren() {
  const [saving, setSaving] = useState(true);

  function save() {
    setSaving(true);
  }

  return (
    <div className="flex flex-wrap items-center gap-2">
      <Button aria-disabled={saving} onClick={saving ? undefined : save}>
        <Spinner loading={saving}>Save changes</Spinner>
      </Button>
      <Button
        variant="outline"
        onClick={() => {
          setSaving(false);
        }}
      >
        Cancel
      </Button>
    </div>
  );
}

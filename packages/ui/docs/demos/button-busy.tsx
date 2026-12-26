import { Button } from "@codefast/ui/button";
import { Spinner } from "@codefast/ui/spinner";
import { useState } from "react";

export default function ButtonBusy() {
  const [saving, setSaving] = useState(true);

  function save() {
    setSaving(true);
  }

  return (
    <div className="flex flex-wrap items-center gap-2">
      <Button aria-disabled={saving} onClick={saving ? undefined : save}>
        {saving ? <Spinner data-icon="inline-start" /> : null}
        {saving ? "Saving…" : "Save changes"}
      </Button>
      <Button
        variant="outline"
        onClick={() => {
          setSaving(false);
        }}
      >
        Cancel
      </Button>
      <Button disabled variant="outline">
        Publish
      </Button>
    </div>
  );
}

import { Button } from "@codefast/ui/button";
import { Spinner } from "@codefast/ui/spinner";
import { useState } from "react";

export default function SpinnerChildren() {
  const [loading, setLoading] = useState(true);

  return (
    <div className="flex flex-wrap items-center gap-4">
      <Button disabled={loading}>
        <Spinner loading={loading}>Save changes</Spinner>
      </Button>
      <Button
        variant="outline"
        onClick={() => {
          setLoading((current) => !current);
        }}
      >
        {loading ? "Stop loading" : "Start loading"}
      </Button>
    </div>
  );
}

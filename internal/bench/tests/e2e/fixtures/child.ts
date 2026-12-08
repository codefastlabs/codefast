// A child entry whose "subject" is the working build; the A/B redirect swaps the base build in.
import { runChild } from "@internal/bench/child";

import { value } from "./working/value.ts";

await runChild(
  [
    {
      id: "value",
      group: "g",
      description: "reads the subject's value",
      batch: 1000,
      check: (output: string) => {
        if (output !== process.env["EXPECTED_VALUE"]) {
          throw new Error(`got ${String(output)}`);
        }
      },
    },
  ],
  { value: () => () => value },
);

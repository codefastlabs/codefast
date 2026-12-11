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
      // Without an expected value, both builds pass, as the A/B tests need.
      check: (output: string) => {
        const expected = process.env["EXPECTED_VALUE"];
        if (expected !== undefined && output !== expected) {
          throw new Error(`got ${String(output)}`);
        }
      },
    },
  ],
  { value: () => () => value },
);

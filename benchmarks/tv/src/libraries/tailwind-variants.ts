/** Upstream `tailwind-variants`' child entry; the only module its process loads a library from. */
import { createTV, tv } from "tailwind-variants";

import { tvLibrary } from "#library";
import { runLibrary } from "#run-library";

await runLibrary(
  tvLibrary({
    tv,
    createTv: createTV,
  }),
);

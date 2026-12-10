/** Upstream `tailwind-variants`' child entry; the only module its process loads a library from. */
import { cn, createTV, tv } from "tailwind-variants";

import type { TvApi } from "#library";
import { tvLibrary } from "#library";
import { runLibrary } from "#run-library";

await runLibrary(
  tvLibrary({
    tv,
    cn: cn as TvApi["cn"],
    createTv: createTV,
  }),
);

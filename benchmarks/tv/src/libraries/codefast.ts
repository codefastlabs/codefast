/** `@codefast/tv`'s child entry, the subject; the only module its process loads a library from. */
import { cn, createTV, tv } from "@codefast/tv";

import type { TvApi } from "#library";
import { tvLibrary } from "#library";
import { runLibrary } from "#run-library";

await runLibrary(
  tvLibrary({
    tv,
    cn: cn as TvApi["cn"],
    createTv: (options) => createTV(options).tv,
  }),
);

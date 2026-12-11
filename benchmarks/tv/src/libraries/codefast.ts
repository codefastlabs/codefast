/** `@codefast/tv`'s child entry, the subject; the only module its process loads a library from. */
import { createTV, tv } from "@codefast/tv";

import { tvLibrary } from "#library";
import { runLibrary } from "#run-library";

await runLibrary(
  tvLibrary({
    tv,
    createTv: (options) => createTV(options).tv,
  }),
);

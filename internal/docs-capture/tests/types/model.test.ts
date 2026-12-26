import type { CommandDescription } from "@codefast/cli";

import type { CommandEntry } from "#model";

describe("CommandEntry", () => {
  // The model repeats the shape, since a site must not type-check the cli's source; so the two are compared here, both
  // ways, because a renamed field that is optional would still fit one way.
  it("is a command as the cli describes it, with the file its spec lives in", () => {
    expectTypeOf<Omit<CommandEntry, "source">>().toEqualTypeOf<CommandDescription>();
    expectTypeOf<CommandEntry["source"]>().toEqualTypeOf<string>();
  });
});

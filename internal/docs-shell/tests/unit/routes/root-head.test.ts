import { en } from "#messages/en";
import { vi as vietnamese } from "#messages/vi";
import { rootHead } from "#routes/root-head";

function titleOf(options: Partial<Parameters<typeof rootHead>[0]>): string | undefined {
  const { meta } = rootHead({ messages: en, site: "di", stylesheet: "/app.css", ...options });

  return meta.find(({ title }) => title !== undefined)?.["title"];
}

describe("rootHead", () => {
  it("titles the 404 in the language of the address", () => {
    expect(titleOf({})).toBe("@codefast/di");
    expect(titleOf({ notFound: true })).toBe(en.notFound.document("@codefast/di"));
    expect(titleOf({ messages: vietnamese, notFound: true })).toBe(vietnamese.notFound.document("@codefast/di"));
    expect(vietnamese.notFound.document("@codefast/di")).not.toBe(en.notFound.document("@codefast/di"));
  });
});

import { githubFileRef } from "#components/on-github";
import type { GithubFile } from "#site-config";

const decisions: GithubFile = { kind: "decisions", path: "packages/ui/DECISIONS.md" };

describe("githubFileRef", () => {
  it("keeps the release tag for a file the tag holds", () => {
    expect(githubFileRef("@codefast/ui@0.16.1", decisions, ["packages/ui/DECISIONS.md"])).toBe("@codefast/ui@0.16.1");
  });

  it("points at main for a file added after the release", () => {
    expect(githubFileRef("@codefast/ui@0.16.1", decisions, ["packages/ui/README.md"])).toBe("main");
  });

  it("keeps the ref when the tag's files are unknown or the site already reads main", () => {
    expect(githubFileRef("@codefast/ui@0.16.1", decisions, undefined)).toBe("@codefast/ui@0.16.1");
    expect(githubFileRef("main", decisions, [])).toBe("main");
  });
});

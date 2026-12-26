import { runInNewContext } from "node:vm";

import { jsLiteral } from "#js-literal";

describe("jsLiteral", () => {
  it("escapes what could close a script or break its line, and gives the value back when it runs", () => {
    const value = { code: "</script>\u2028\u2029<!--", list: [1, null, "a > b"] };
    const literal = jsLiteral(value);

    expect(literal).not.toMatch(/[<>\u2028\u2029]/);
    expect(JSON.stringify(runInNewContext(`(${literal})`))).toBe(JSON.stringify(value));
  });
});

import type { ApiMember } from "@internal/docs-api/model";
import { cleanup, screen, within } from "@testing-library/react";

import { MemberList } from "#parts/api/member-list";
import { apiMember, paragraph } from "#tests/unit/support/api";
import { renderInSite } from "#tests/unit/support/site";

vi.mock("virtual:docs-api/index", async () => {
  const { apiIndexOf } = await import("#tests/unit/support/api");

  return { apiIndex: apiIndexOf("container", ["Container", "Resolver"]), apiPages: {} };
});

afterEach(() => {
  cleanup();
});

function method(signature: string, parts: Partial<ApiMember> = {}): ApiMember {
  return apiMember(signature.split(/[(<]/)[0] ?? "", { kind: "method", signature, ...parts });
}

function signaturesIn(element: Element): ReadonlyArray<string> {
  return [...element.querySelectorAll("code")].map(({ textContent }) => textContent);
}

describe("MemberList", () => {
  it("lists each member under its signature, with every overload of a method in one item", () => {
    renderInSite(
      <MemberList
        members={[
          apiMember("size", { readonly: true, signature: "readonly size: number" }),
          method("put(value: string): void", { summary: [paragraph("Puts one thing in.")] }),
          method("put(values: Array<string>, options?: PutOptions): void", {
            summary: [paragraph("Puts several things in.")],
          }),
        ]}
      />,
    );

    const [size, put, ...rest] = screen.getAllByRole("listitem");

    expect(screen.getByRole("heading", { level: 3 }).textContent).toBe("Members");
    expect(size && signaturesIn(size)).toEqual(["readonly size: number"]);
    expect(put && signaturesIn(put)).toEqual([
      "put(value: string): void",
      "put(values: Array<string>, options?: PutOptions): void",
    ]);
    expect(put?.textContent).toMatch(/void.*Puts one thing in\..*void.*Puts several things in\./);
    expect(rest).toEqual([]);
  });

  it("puts what another type declares last, under that type's name, which links to it when it is an export", () => {
    renderInSite(
      <MemberList
        members={[
          method("load(): void"),
          method("resolve(): string", { inheritedFrom: "Resolver" }),
          method("bind(): void", { inheritedFrom: "Binder" }),
        ]}
      />,
    );

    const headings = screen.getAllByRole("heading", { level: 3 });
    const lists = screen.getAllByRole("list");

    expect(headings.map(({ textContent }) => textContent)).toEqual(["Members", "From Resolver", "From Binder"]);
    expect(lists.flatMap(signaturesIn)).toEqual(["load(): void", "resolve(): string", "bind(): void"]);
    expect(screen.getByRole("link", { name: "Resolver" }).getAttribute("href")).toBe("/api/container#resolver");
    expect(screen.queryByRole("link", { name: "Binder" })).toBeNull();
  });

  it.each([
    ["a method", "resolve<Value>(token: Token<Value>): Value", "resolve"],
    ["a property", "readonly only?: boolean", "only"],
    ["an accessor", "get get(): string", "get"],
    ["a name in quotes", '"aria-label"?: string', '"aria-label"'],
    ["a symbol", "readonly [Symbol.toStringTag]: string", "[Symbol.toStringTag]"],
    ["a literal without a type", 'readonly code = "FULL"', "code"],
  ])("has the name of %s stand out", (_kind, signature, name) => {
    const { container } = renderInSite(<MemberList members={[apiMember("any", { signature })]} />);

    expect(container.querySelector("code b")?.textContent).toBe(name);
    expect(signaturesIn(container)).toEqual([signature]);
  });

  it("gives each line of a signature its own, and has one that is too long go on further in than it starts", () => {
    const { container } = renderInSite(
      <MemberList members={[method("put(\n  value: {\n    wide: number;\n  },\n): void")]} />,
    );

    expect(
      [...container.querySelectorAll<HTMLElement>("code > span")].map((line) => [
        line.textContent,
        line.style.getPropertyValue("--in"),
      ]),
    ).toEqual([
      ["put(", ""],
      ["  value: {", "2ch"],
      ["    wide: number;", "4ch"],
      ["  },", "2ch"],
      ["): void", ""],
    ]);
  });

  it("says why not to use a member before what it does, and all else after", () => {
    renderInSite(
      <MemberList
        members={[
          method("get(): string", {
            deprecated: [paragraph("Use `resolve` instead.")],
            remarks: [paragraph("It never waits.")],
            summary: [paragraph("Gives the value.")],
          }),
        ]}
      />,
    );

    expect(within(screen.getByRole("listitem")).getByText("Gives the value.").tagName).toBe("P");
    expect(screen.getByRole("listitem").textContent).toBe(
      "get(): stringDeprecatedUse `resolve` instead.Gives the value.RemarksIt never waits.",
    );
  });

  it("says what a member needs when only some sides of a union take it", () => {
    renderInSite(
      <MemberList members={[method("open(): void", { condition: { member: "kind", values: ['"box"'] } })]} />,
    );

    expect(screen.getByText('when kind is "box"')).toBeDefined();
  });
});

import { describe, expect, it } from "vitest";

import type { ContestedProp } from "#audit/props/domain/contested-prop";
import { findContestedProps, judgeContestedProp } from "#audit/props/domain/contested-prop";

/** Finds the contested props of a component whose body returns the given JSX. */
function find(jsx: string, options: { readonly params?: string; readonly before?: string } = {}): Array<ContestedProp> {
  const { params = "{ className, ...props }: BoxProps", before = "" } = options;
  return findContestedProps("box.tsx", `function Box(${params}) {\n${before}\n  return ${jsx};\n}\n`);
}

const namesOf = (found: ReadonlyArray<ContestedProp>): Array<string> => found.map(({ name }) => name);

describe("findContestedProps", () => {
  it("finds a handler and a ref before the caller's props, which replace them", () => {
    expect(find("<div ref={own} onClick={() => {}} className={className} {...props} />")).toMatchObject([
      { name: "ref", raw: "ref={own}", line: 3, keepsCallers: true, spread: { name: "props" } },
      { name: "onClick", raw: "onClick={() => {}}", line: 3, keepsCallers: true },
    ]);
  });

  it("finds one after the caller's props, which it replaces", () => {
    expect(find("<div {...props} onClick={own} />")).toMatchObject([{ name: "onClick", keepsCallers: false }]);
  });

  it("points at the spread by its span, which the type checker reads", () => {
    const source = "const Box = memo((props: BoxProps) => <div ref={own} {...props} />);\n";
    const [found] = findContestedProps("box.tsx", source);

    expect(source.slice(found?.spread.start, found?.spread.end)).toBe("props");
    expect(source.slice((found?.spread.start ?? 0) - 4, found?.spread.start)).toBe("{...");
  });

  it("leaves alone what the component takes out of the props", () => {
    expect(
      find("<div ref={composed} onClick={composed} {...props} />", { params: "{ onClick, ref, ...props }: BoxProps" }),
    ).toStrictEqual([]);
    expect(
      find("<div onClick={composed} {...rest} />", {
        params: "props: BoxProps",
        before: "const { onClick, ...rest } = props;",
      }),
    ).toStrictEqual([]);
  });

  it("follows the props into the body, whole or in part", () => {
    expect(
      namesOf(
        find("<div ref={own} onClick={own} {...rest} />", {
          params: "{ onClick, ...props }: BoxProps",
          before: "const { id, ...rest } = props;",
        }),
      ),
    ).toStrictEqual(["ref"]);
    expect(namesOf(find("<div onClick={own} {...given} />", { before: "const given = props;" }))).toStrictEqual([
      "onClick",
    ]);
  });

  it("leaves alone one of its own that a component composes with the caller's by hand", () => {
    expect(
      find("<div {...props} onClick={(event) => { props.onClick?.(event); own(); }} />", { params: "props: BoxProps" }),
    ).toStrictEqual([]);
    expect(
      find("<div {...props} onClick={handleClick} />", {
        params: "props: BoxProps",
        before: "const { onClick } = props;\n  const handleClick = compose(onClick, own);",
      }),
    ).toStrictEqual([]);
  });

  it("still finds one composed by hand that the caller's then replaces", () => {
    expect(
      namesOf(find("<div onClick={compose(props.onClick, own)} {...props} />", { params: "props: BoxProps" })),
    ).toStrictEqual(["onClick"]);
  });

  it("asks nothing of other props, other spreads and names that hide the caller's", () => {
    expect(find('<div role="group" onclick={own} {...props} />')).toStrictEqual([]);
    expect(find("<div onClick={own} {...rootProps} />")).toStrictEqual([]);
    expect(find("<div>{items.map((props) => <i onClick={own} {...props} />)}</div>")).toStrictEqual([]);
    expect(find("<div>{items.map(({ id, ...props }) => <i onClick={own} {...props} />)}</div>")).toStrictEqual([]);
    expect(find("<div onClick={own} {...props} />", { before: "const [props] = useOther();" })).toStrictEqual([]);
  });

  it("reads components alone, in `.tsx` files alone", () => {
    expect(findContestedProps("box.ts", "function Box(props) { return <div ref={own} {...props} />; }")).toStrictEqual(
      [],
    );
    expect(
      findContestedProps("box.tsx", "function renderBox(props) { return <div ref={own} {...props} />; }"),
    ).toStrictEqual([]);
    expect(findContestedProps("box.tsx", "function Box() { return <div ref={own} {...props} />; }")).toStrictEqual([]);
  });
});

describe("judgeContestedProp", () => {
  const [before, after] = [
    ...find("<div onClick={own} {...props} />"),
    ...find("<div {...props} onClick={own} />"),
  ] as [ContestedProp, ContestedProp];

  it("says which of the two is lost", () => {
    expect(judgeContestedProp(before, true)?.reason).toBe(
      "a caller's `onClick` replaces it through `{...props}` — take `onClick` out of the props and compose the two",
    );
    expect(judgeContestedProp(after, true)?.reason).toMatch(/^it replaces a caller's `onClick` through/);
  });

  it("passes one no caller can give, and reports props whose type did not resolve", () => {
    expect(judgeContestedProp(before, false)).toBeUndefined();
    expect(judgeContestedProp(before, undefined)?.reason).toMatch(/^`props` did not resolve to a type/);
  });
});

import { cleanup, screen } from "@testing-library/react";

import { CommentDetails, Deprecation, TypeParameters } from "#parts/api/comment-details";
import { apiComment, paragraph } from "#tests/unit/support/api";
import { renderInSite } from "#tests/unit/support/site";

vi.mock("virtual:docs-api/index", async () => {
  const { apiIndexOf } = await import("#tests/unit/support/api");

  return { apiIndex: apiIndexOf("errors", ["FullError"]), apiPages: {} };
});

afterEach(() => {
  cleanup();
});

const COMMENT = apiComment({
  deprecated: [paragraph("Use another one.")],
  examples: [[{ code: "crate.put(1);", kind: "code", language: "ts" }], [paragraph("Or two.")]],
  params: [
    { content: [paragraph("What to put in.")], name: "value" },
    { content: [], name: "label" },
  ],
  remarks: [paragraph("It lands on top.")],
  returns: [paragraph("The crate.")],
  see: [[paragraph("The guide.")], [paragraph("The spec.")]],
  throws: [{ content: [paragraph("when nothing more fits.")], name: "FullError" }],
  typeParams: [{ content: [paragraph("What it holds.")], name: "Value" }],
});

/** The text of each part, its label first. */
function partsIn(container: Element): ReadonlyArray<string> {
  return [...container.children].map(({ textContent }) => textContent);
}

describe("the parts of a comment", () => {
  it("show each under its label, in one order", () => {
    const { container } = renderInSite(
      <>
        <Deprecation comment={COMMENT} />
        <TypeParameters comment={COMMENT} />
        <CommentDetails comment={COMMENT} />
      </>,
    );

    expect(partsIn(container)).toEqual([
      "DeprecatedUse another one.",
      "Type parametersValue What it holds.",
      "Parametersvalue What to put in.label ",
      "ReturnsThe crate.",
      "ThrowsFullError when nothing more fits.",
      "RemarksIt lands on top.",
      "Examplecrate.put(1);",
      "ExampleOr two.",
      "See alsoThe guide.The spec.",
    ]);
  });

  it("name the property they are on, for one whose row is in a table", () => {
    const { container } = renderInSite(
      <CommentDetails
        comment={apiComment({ params: COMMENT.params.slice(0, 1), remarks: COMMENT.remarks })}
        property="onPut"
      />,
    );

    expect(partsIn(container)).toEqual(["onPut parametersvalue What to put in.", "onPut remarksIt lands on top."]);
  });

  it("show nothing of a comment that says no more than its description", () => {
    const comment = apiComment({ summary: [paragraph("Puts one thing in.")] });
    const { container } = renderInSite(
      <>
        <Deprecation comment={comment} />
        <TypeParameters comment={comment} />
        <CommentDetails comment={comment} />
      </>,
    );

    expect(container.childElementCount).toBe(0);
  });

  it("link an error the package exports, and no other name", () => {
    renderInSite(
      <CommentDetails
        comment={apiComment({
          params: [{ content: [], name: "FullError" }],
          throws: [
            { content: [paragraph("when full.")], name: "FullError" },
            { content: [paragraph("when sealed.")], name: "TypeError" },
          ],
        })}
      />,
    );

    expect(screen.getAllByRole("link").map((link) => [link.textContent, link.getAttribute("href")])).toEqual([
      ["FullError", "/api/errors#full-error"],
    ]);
    expect(screen.getAllByRole("term").map(({ textContent }) => textContent)).toEqual([
      "FullError",
      "FullError",
      "TypeError",
    ]);
  });

  it("have an error without a name read out as one", () => {
    renderInSite(<CommentDetails comment={apiComment({ throws: [{ content: [paragraph("When it is full.")] }] })} />);

    expect(screen.getByRole("term").textContent).toBe("An error");
    expect(screen.getByRole("term").className).toBe("sr-only");
    expect(screen.getByRole("definition").textContent).toBe("When it is full.");
  });
});

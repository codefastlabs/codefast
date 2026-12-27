import { en } from "#messages/en";
import { contentWords } from "#node/content-words";

describe("contentWords", () => {
  it("writes a label of the page as it stands in the text of its Markdown", () => {
    const { chain, parts } = contentWords("en").markdown;

    expect(en.chain.fault).toBe("At fault: ");
    expect(chain.fault).toBe("at fault: ");
    expect(en.anatomy.write).toBe("You write");
    expect(parts.write).toBe("You write: ");
  });

  it("names the control of the privacy choices as the footer does", () => {
    expect(contentWords("en").markdown.privacyChoices.join("")).toContain(
      `, or from ${en.consent.title} in the footer`,
    );
  });
});

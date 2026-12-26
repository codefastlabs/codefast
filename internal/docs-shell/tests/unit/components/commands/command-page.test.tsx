import type { CommandCapture, CommandOption, CommandReference } from "@internal/docs-capture/model";
import { cleanup, fireEvent, screen } from "@testing-library/react";
import type { ReactNode } from "react";

import { CommandPage } from "#components/commands/command-page";
import { CommandsIndexPage } from "#components/commands/commands-index-page";
import { commandNavGroups } from "#components/docs-nav";
import { renderInSite } from "#tests/unit/support/site";

vi.mock("@tanstack/react-router", () => ({
  Link: ({ children, to }: { readonly children: ReactNode; readonly to: string }) => <a href={to}>{children}</a>,
  notFound: () => new Error("not found"),
  useLocation: () => ({ pathname: "/commands" }),
}));

vi.mock("virtual:docs-shell/commands", () => {
  const shared: ReadonlyArray<CommandOption> = [
    { flags: "--json", help: "Print one JSON document" },
    { flags: "-v, --verbose", help: "Print the stack trace" },
  ];

  // Typed by the package that writes the data, so a field it renames fails here and not on a page.
  const mocked: { readonly captures: Record<string, CommandCapture>; readonly commandReference: CommandReference } = {
    captures: {
      "audit-links": {
        args: ["audit:links"],
        exitCode: 1,
        output: "\nREADME.md\n  3: #setup → anchor not found\n\n✗ audit:links: 1 finding in 1 file (0.00s)\n",
      },
      "audit-links-json": {
        args: ["audit:links", "--json"],
        exitCode: 1,
        output: '{"ok":false,"command":"audit:links"}\n',
      },
    },
    commandReference: {
      commands: [
        {
          configKey: "audit.links",
          description: "Report broken links",
          group: "audit",
          name: "audit:links",
          options: [...shared, { flags: "--base <ref>", help: "A git ref", value: "ref" }],
          source: "packages/cli/src/audit/links/command.ts",
          target: { help: "A file or directory to scan" },
        },
        {
          description: "Prepare packages for publish",
          group: "write",
          name: "publish:prepare",
          options: [...shared, { flags: "--dry-run", help: "Report only" }],
          source: "packages/cli/src/publish/command.ts",
          target: { help: "A package" },
        },
      ],
      source: "packages/cli/src/commands.ts",
    },
  };

  return mocked;
});

afterEach(() => {
  cleanup();
});

describe("CommandPage", () => {
  it("shows the usage, a value option with its placeholder, and the command's config key", () => {
    renderInSite(<CommandPage name="audit:links" />);

    expect(screen.getByRole("heading", { level: 1 }).textContent).toBe("audit:links");
    expect(screen.getByText("codefast audit:links [options] [target]", { selector: "code" })).toBeDefined();

    const base = screen.getByText("--base <ref>").closest("tr");

    expect(base?.querySelectorAll("td")[1]?.textContent).toBe("Kindoption");
    expect(screen.getByText("audit.links")).toBeDefined();
    expect(screen.getByRole("link", { name: "Configure the CLI" }).getAttribute("href")).toBe(
      "/guides/how-to/configure-the-cli",
    );
  });

  it("keeps the CLI's marks in the captured report and names them for a screen reader", () => {
    renderInSite(<CommandPage name="audit:links" />);

    const report = screen.getByLabelText("Captured report, scrollable");

    expect(report.textContent).toContain("✗Failed: audit:links: 1 finding in 1 file (0.00s)");
    expect(report.querySelector(".text-destructive")?.textContent).toBe("✗Failed:");
    expect(report.textContent).toContain("3: #setup → anchor not found");
  });

  it("shows the JSON document indented under its own tab, and says so in the caption", () => {
    renderInSite(<CommandPage name="audit:links" />);
    fireEvent.mouseDown(screen.getByRole("tab", { name: "--json" }));

    const lines = screen.getByRole("group", { name: "JSON output, scrollable" }).querySelectorAll("code > span");

    expect([...lines].map((line) => line.textContent)).toEqual([
      "$ codefast audit:links --json",
      "{",
      '  "ok": false,',
      '  "command": "audit:links"',
      "}",
    ]);
    expect(screen.getByText(/^Captured by docs-capture/).textContent).toMatch(/with --json .* indented here · exit 1$/);
    expect(screen.queryByRole("group", { name: "Captured report, scrollable" })).toBeNull();
  });

  it("drops the config sentence for a command that reads no config section", () => {
    renderInSite(<CommandPage name="publish:prepare" />);

    const exitCodes = screen.getByRole("heading", { name: "Exit codes and config" }).nextElementSibling;

    expect(exitCodes?.textContent).toBe("Every command shares the same exit codes: Read JSON output and exit codes.");
  });

  it("leaves out the Output section when the command has no captured run", () => {
    renderInSite(<CommandPage name="publish:prepare" />);

    expect(screen.queryByRole("heading", { name: "Output" })).toBeNull();
  });
});

describe("CommandsIndexPage", () => {
  it("lists the commands by group, writers first", () => {
    renderInSite(<CommandsIndexPage />);

    expect(screen.getAllByRole("heading", { level: 2 }).map((heading) => heading.textContent)).toEqual([
      "Write",
      "Audit",
    ]);
    fireEvent.change(screen.getByLabelText("Filter commands"), { target: { value: "links" } });
    expect(screen.getAllByRole("heading", { level: 2 }).map((heading) => heading.textContent)).toEqual(["Audit"]);
  });
});

describe("commandNavGroups", () => {
  it("leads with the index, then each group's commands", () => {
    expect(commandNavGroups()).toEqual([
      { links: [{ title: "All commands", url: "/commands" }] },
      { links: [{ title: "publish:prepare", url: "/commands/publish-prepare" }], title: "Write" },
      { links: [{ title: "audit:links", url: "/commands/audit-links" }], title: "Audit" },
    ]);
  });
});

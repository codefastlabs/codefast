import { AppearanceProvider } from "@codefast/theme";
import { cleanup, fireEvent, screen, waitFor } from "@testing-library/react";

import { LogoMenu } from "#frame/logo-menu";
import { APPEARANCE_STORAGE } from "#privacy/preferences";
import { logoSvg } from "#site/brand-files";
import { renderInSite } from "#tests/unit/support/site";

const originalClipboard = navigator.clipboard;
let copied: string | undefined;

/** An entry of the clipboard, which takes its data as a promise. */
class ClipboardItemStub {
  readonly data: Readonly<Record<string, Promise<Blob>>>;

  constructor(data: Readonly<Record<string, Promise<Blob>>>) {
    this.data = data;
  }
}

const write = vi.fn(async ([item]: ReadonlyArray<ClipboardItemStub>) => {
  copied = await (await item?.data["text/plain"])?.text();
});

/** Right-clicks the logo of a page in `appearance`, and gives it. */
async function openMenu(appearance: "dark" | "light" = "light"): Promise<HTMLElement> {
  renderInSite(
    <AppearanceProvider appearance={appearance} storage={APPEARANCE_STORAGE}>
      <LogoMenu>
        <a href="https://codefastlabs.com">codefastlabs</a>
      </LogoMenu>
    </AppearanceProvider>,
  );

  const logo = screen.getByRole("link", { name: "codefastlabs" });

  fireEvent.contextMenu(logo);
  await screen.findByRole("menu", { name: "Logo" });

  return logo;
}

beforeEach(() => {
  copied = undefined;
  write.mockClear();
  vi.stubGlobal("ClipboardItem", ClipboardItemStub);
  Object.defineProperty(navigator, "clipboard", { configurable: true, value: { write } });
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  Object.defineProperty(navigator, "clipboard", { configurable: true, value: originalClipboard });
});

describe("LogoMenu", () => {
  it("opens on a right-click in place of the browser's menu, and leads to the brand page", async () => {
    await openMenu();

    expect(screen.getAllByRole("menuitem").map((item) => item.textContent)).toEqual([
      "Copy mark as SVG",
      "Copy lockup as SVG",
      "Brand assets",
    ]);
    expect(screen.getByRole("menuitem", { name: "Brand assets" }).getAttribute("href")).toBe(
      "https://codefastlabs.com/brand",
    );
  });

  it.each(["light", "dark"] as const)("copies the file for a page in %s, stays open and says so", async (scheme) => {
    await openMenu(scheme);
    fireEvent.click(screen.getByRole("menuitem", { name: "Copy lockup as SVG" }));

    expect(await screen.findByRole("menuitem", { name: "Copied" })).toBeDefined();
    expect(screen.getByRole("menuitem", { name: "Copy mark as SVG" })).toBeDefined();
    expect(screen.getByText("Lockup copied as SVG")).toBeDefined();
    expect(copied).toBe(logoSvg("lockup", scheme));
  });

  it("starts the copy within the press, since a browser refuses one that waits first", async () => {
    await openMenu();
    fireEvent.click(screen.getByRole("menuitem", { name: "Copy mark as SVG" }));

    expect(write).toHaveBeenCalledOnce();
    expect(copied).toBeUndefined();
    await waitFor(() => {
      expect(copied).toBe(logoSvg("mark", "light"));
    });
  });

  it("says that a copy failed", async () => {
    write.mockRejectedValueOnce(new Error("Not allowed"));
    await openMenu();
    fireEvent.click(screen.getByRole("menuitem", { name: "Copy mark as SVG" }));

    expect(await screen.findByRole("menuitem", { name: "Copy failed" })).toBeDefined();
    expect(screen.getByText("Copying the logo failed")).toBeDefined();
  });
});

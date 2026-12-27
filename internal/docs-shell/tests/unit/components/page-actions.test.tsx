import { act, cleanup, fireEvent, screen } from "@testing-library/react";

import { PageActions } from "#components/page-actions";
import { MessagesContext } from "#messages/context";
import { vi as vietnamese } from "#messages/vi";
import { renderInSite } from "#tests/unit/support/site";

const fetchMock = vi.fn<typeof fetch>();
const originalClipboard = navigator.clipboard;
let copied: string | undefined;

/** An entry of the clipboard, which takes its data as a promise. */
class ClipboardItemStub {
  readonly data: Readonly<Record<string, Promise<Blob>>>;

  constructor(data: Readonly<Record<string, Promise<Blob>>>) {
    this.data = data;
  }
}

/** Makes a copy as a browser does: once its text has arrived, and never without it. */
const write = vi.fn(async ([item]: ReadonlyArray<ClipboardItemStub>) => {
  copied = await (await item?.data["text/plain"])?.text();
});

beforeEach(() => {
  copied = undefined;
  fetchMock.mockReset();
  write.mockClear();
  vi.stubGlobal("fetch", fetchMock);
  vi.stubGlobal("ClipboardItem", ClipboardItemStub);
  Object.defineProperty(navigator, "clipboard", { configurable: true, value: { write } });
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  Object.defineProperty(navigator, "clipboard", { configurable: true, value: originalClipboard });
});

describe("PageActions", () => {
  beforeEach(() => {
    renderInSite(<PageActions page={{ slug: "components/box" }} />);
  });

  it("downloads the Markdown of its own page, once the button is pressed, and copies it", async () => {
    fetchMock.mockResolvedValue(new Response("# Box\n"));

    expect(fetchMock).not.toHaveBeenCalled();

    fireEvent.click(screen.getByRole("button", { name: "Copy page" }));

    expect(await screen.findByRole("button", { name: "Copied" })).toBeDefined();
    expect(screen.getByText("Page copied as Markdown")).toBeDefined();
    expect(fetchMock.mock.calls).toEqual([["/components/box.md"]]);
    expect(copied).toBe("# Box\n");
  });

  it("starts the copy within the press, since a browser refuses one that waits for the download first", async () => {
    const download = Promise.withResolvers<Response>();

    fetchMock.mockReturnValue(download.promise);
    fireEvent.click(screen.getByRole("button", { name: "Copy page" }));

    expect(write).toHaveBeenCalledOnce();
    expect(copied).toBeUndefined();

    await act(async () => {
      download.resolve(new Response("# Box\n"));
    });

    expect(await screen.findByRole("button", { name: "Copied" })).toBeDefined();
    expect(copied).toBe("# Box\n");
  });

  it("says that the copy failed when the address has no Markdown", async () => {
    fetchMock.mockResolvedValue(new Response("<!doctype html>", { status: 404 }));
    fireEvent.click(screen.getByRole("button", { name: "Copy page" }));

    expect((await screen.findByRole("button", { name: "Copy failed" })).querySelector(".lucide-x")).not.toBeNull();
    expect(screen.getByText("Copying the page failed")).toBeDefined();
    expect(copied).toBeUndefined();
  });
});

describe("PageActions in another language", () => {
  it.each([
    ["a translated page", undefined, "/vi/components/box.md"],
    ["a page left in English", "en", "/components/box.md"],
  ])("copies the text the reader sees of %s", async (_what, lang, address) => {
    fetchMock.mockResolvedValue(new Response("# Box\n"));
    renderInSite(
      <MessagesContext value={vietnamese}>
        <PageActions page={{ lang, slug: "components/box" }} />
      </MessagesContext>,
    );
    fireEvent.click(screen.getByRole("button", { name: "Sao chép trang" }));

    expect(await screen.findByRole("button", { name: "Đã sao chép" })).toBeDefined();
    expect(fetchMock.mock.calls).toEqual([[address]]);
  });
});

// @vitest-environment node
import type { ComponentType } from "react";
import { createElement, Suspense, use } from "react";
import { renderToReadableStream } from "react-dom/server";

import type { DocsPrerenderOptions } from "#node/prerender";
import { docsPrerender } from "#node/prerender";

type SitePages = DocsPrerenderOptions["content"];

const GENERATED = ["/api", "/api/select", "/commands", "/commands/audit"];

function page(url: string, language: string): ReturnType<SitePages["pages"]>[number] {
  const slug = url.slice(1);
  const frontmatter = { description: "What it is.", title: "Page" };

  return {
    demos: [],
    file: `en/${slug}.mdx`,
    frontmatter,
    language,
    section: [],
    slug,
    sourcePath: `en/${slug}`,
    toc: [],
    url,
  };
}

/** The pages of a site whose `/start` alone is translated, when it ships Vietnamese. */
function content(languages: ReadonlyArray<string> = []): SitePages {
  return { languages: [...languages], pages: (language = "en") => [page("/", "en"), page("/start", language)] };
}

interface PartProps {
  /** Settles once the page around the part is on its way. */
  readonly sent: Promise<void>;
}

/** The HTML React sends for a page with one part. */
async function drawPage(Part: ComponentType<PartProps>): Promise<string> {
  const { promise: sent, resolve: markSent } = Promise.withResolvers<void>();
  const part = createElement(Suspense, null, createElement(Part, { sent }));
  const stream = await renderToReadableStream(createElement("main", null, part), { onError: () => {} });
  const decoder = new TextDecoder();
  let html = "";

  for await (const chunk of stream) {
    html += decoder.decode(chunk, { stream: true });
    markSent();
  }

  return html;
}

describe("docsPrerender", () => {
  it("lists the authored pages, then the generated ones, for Start to render without crawling", () => {
    const plan = docsPrerender({ content: content(), generatedPages: GENERATED });

    expect(plan.paths).toEqual(["/", "/start", ...GENERATED]);
    expect(plan.startOptions.pages).toEqual(plan.paths.map((url) => ({ path: url })));
    expect(plan.startOptions.prerender).toMatchObject({ autoStaticPathsDiscovery: false, crawlLinks: false });
  });

  it("writes every page in every language, and lists for the sitemap those with text in that language", () => {
    const plan = docsPrerender({ content: content(["vi"]), generatedPages: GENERATED });

    expect(plan.startOptions.pages.map(({ path }) => path)).toEqual([
      "/",
      "/start",
      ...GENERATED,
      "/vi",
      "/vi/start",
      ...GENERATED.map((url) => `/vi${url}`),
    ]);
    expect(plan.paths).toEqual(["/", "/start", ...GENERATED, "/vi/start"]);
  });

  it("also writes the page a gallery's framed demos run in, once, and leaves it out of the sitemap", () => {
    const plan = docsPrerender({ content: content(["vi"]), generatedPages: [...GENERATED, "/components"] });

    expect(plan.startOptions.pages.filter(({ path }) => path.endsWith("/demo-frame"))).toEqual([
      { path: "/demo-frame" },
    ]);
    expect(plan.paths).not.toContain("/demo-frame");
    expect(() => plan.assertWritten()).toThrow("/demo-frame");
    expect(docsPrerender({ content: content(), generatedPages: GENERATED }).startOptions.pages).not.toContainEqual({
      path: "/demo-frame",
    });
  });

  it("names every planned page Start has not written", () => {
    const plan = docsPrerender({ content: content(["vi"]), generatedPages: GENERATED });
    const [first, ...rest] = plan.startOptions.pages.map(({ path }) => path);

    for (const path of rest) {
      plan.startOptions.prerender.onSuccess({ html: "<main></main>", page: { path } });
    }

    expect(() => plan.assertWritten()).toThrow(`docs-shell: these pages were not prerendered:\n  ${String(first)}`);

    plan.startOptions.prerender.onSuccess({ html: "<main></main>", page: { path: String(first) } });
    expect(() => plan.assertWritten()).not.toThrow();
  });

  it("names every page a part of which threw, before the page was sent or after", async () => {
    const plan = docsPrerender({ content: content(["vi"]), generatedPages: [] });
    const Whole = () => "A demo";
    const WholeLater = ({ sent }: PartProps) => {
      use(sent);

      return "A demo";
    };
    const Throws = () => {
      throw new Error("a demo that throws");
    };
    const ThrowsLater = ({ sent }: PartProps) => {
      use(sent);
      throw new Error("a demo that throws");
    };
    const parts = { "/": Whole, "/start": Throws, "/vi": WholeLater, "/vi/start": ThrowsLater };

    for (const [path, Part] of Object.entries(parts)) {
      plan.startOptions.prerender.onSuccess({ html: await drawPage(Part), page: { path } });
    }

    expect(() => plan.assertWritten()).toThrow(
      /^docs-shell: a part of these pages threw [^\n]+:\n {2}\/start\n {2}\/vi\/start$/,
    );
  });
});

// @vitest-environment node
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { createContext, runInContext } from "node:vm";

import { writeSearchIndexes } from "#node/search-indexes";

/** What Pagefind's worker answers a message with. */
interface WorkerAnswer {
  readonly error?: string;
  readonly id: string;
  readonly result?: { readonly results: ReadonlyArray<unknown> };
}

/** What a page sends to Pagefind's worker: a call of a method of one of its indexes. */
interface WorkerCall {
  readonly args: ReadonlyArray<unknown>;
  readonly id: string;
  readonly instanceId: string;
  readonly method: string;
}

describe("writeSearchIndexes", () => {
  let outputDir = "";

  beforeEach(() => {
    outputDir = mkdtempSync(path.join(tmpdir(), "docs-shell-search-indexes-"));
  });

  afterEach(() => {
    rmSync(outputDir, { force: true, recursive: true });
  });

  /** Runs the worker of the index as a browser does, with the same files on every site, and tells what it asks for. */
  function startWorker() {
    const asked: Array<string> = [];
    const waiting = new Map<string, (answer: WorkerAnswer) => void>();
    let receive: (event: { readonly data: WorkerCall }) => void = () => undefined;
    const scope = createContext({
      TextDecoder,
      TextEncoder,
      URL,
      addEventListener: (_type: string, listener: typeof receive) => {
        receive = listener;
      },
      console,
      fetch: (address: string) => {
        asked.push(address);

        return Promise.resolve(new Response(readFileSync(path.join(outputDir, new URL(address).pathname))));
      },
      location: { href: "https://di.codefastlabs.com/" },
      postMessage: (answer: WorkerAnswer) => waiting.get(answer.id)?.(answer),
      setTimeout,
    });

    runInContext("globalThis.self = globalThis;", scope);
    runInContext(readFileSync(path.join(outputDir, "pagefind/pagefind-worker.js"), "utf8"), scope);

    return {
      asked,
      call: (instanceId: string, method: string, ...args: ReadonlyArray<unknown>): Promise<WorkerAnswer> => {
        const id = String(waiting.size);
        const { promise, resolve } = Promise.withResolvers<WorkerAnswer>();

        waiting.set(id, resolve);
        receive({ data: { args, id, instanceId, method } });

        return promise;
      },
    };
  }

  it("has the worker ask for its engine once, though the index of every site comes with it", async () => {
    mkdirSync(path.join(outputDir, "guides"), { recursive: true });
    writeFileSync(
      path.join(outputDir, "guides/index.html"),
      '<!doctype html><html lang="en"><body><article data-pagefind-body=""><h1>Guides</h1><p>Disposed once.</p></article></body></html>',
    );
    await writeSearchIndexes({
      content: { languages: [], markdown: () => Promise.resolve(""), pages: () => [] },
      outputDir,
      paths: ["/guides"],
    });

    const { asked, call } = startWorker();

    for (const site of ["di", "ui"]) {
      await call(site, "init", {
        basePath: `https://${site}.codefastlabs.com/pagefind/`,
        language: "en",
        primary: true,
      });
      expect(await call(site, "filters")).not.toHaveProperty("error");
    }

    // The engine knows the endings of English, so both sites are searched with it and not with none.
    for (const site of ["di", "ui"]) {
      expect((await call(site, "search", "disposing", {})).result?.results).toHaveLength(1);
    }

    expect(asked.filter((address) => address.includes("/pagefind-entry.json"))).toHaveLength(2);
    expect(asked.filter((address) => address.includes("/wasm."))).toEqual([
      "https://di.codefastlabs.com/pagefind/wasm.en.pagefind",
    ]);
  });
});

/** Serves what the build of a site left in `.vercel/output`, by the same steps as Vercel. */

import { createReadStream, readFileSync, statSync } from "node:fs";
import { createServer } from "node:http";
import type { IncomingMessage, ServerResponse } from "node:http";
import { createRequire, stripTypeScriptTypes } from "node:module";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

/** Where the page finds the modules of `src/in-page`, and axe. */
const OWN_FILES = "/@site-check/";

/** The scripts that count visits, which Vercel serves on a deployment alone. */
const VERCEL_SCRIPTS = /^\/_vercel\/(?:speed-)?insights\//;

const CONTENT_TYPES: Readonly<Record<string, string>> = {
  ".css": "text/css",
  ".html": "text/html; charset=utf-8",
  ".ico": "image/x-icon",
  ".js": "text/javascript",
  ".json": "application/json",
  ".md": "text/markdown; charset=utf-8",
  ".png": "image/png",
  ".svg": "image/svg+xml",
  ".txt": "text/plain; charset=utf-8",
  ".woff2": "font/woff2",
  ".xml": "application/xml",
};

/**
 * A step in the `routes` of `config.json`: the static files, or what to do with the addresses that `src` matches.
 *
 * @see https://vercel.com/docs/build-output-api/configuration#routes
 */
type Route =
  | { readonly handle: "filesystem" }
  | {
      readonly continue?: boolean;
      readonly dest?: string;
      readonly headers?: Readonly<Record<string, string>>;
      readonly src: string;
      readonly status?: number;
    };

/** The server function: one `fetch` for all that no file answers. */
interface ServerFunction {
  readonly fetch: (request: Request) => Promise<Response> | Response;
}

const KNOWN_KEYS = new Set(["continue", "dest", "handle", "headers", "src", "status"]);

/** A route with its `src` ready to match. */
type Step = Exclude<Route, { readonly src: string }> | (Extract<Route, { readonly src: string }> & { pattern: RegExp });

/** Reads the routes, and refuses one that this server would silently take for something else. */
function readSteps(output: string): ReadonlyArray<Step> {
  const { routes } = JSON.parse(readFileSync(path.join(output, "config.json"), "utf8")) as {
    readonly routes: ReadonlyArray<Route>;
  };
  const unknown = routes.find(
    (route) =>
      Object.keys(route).some((key) => !KNOWN_KEYS.has(key)) || ("handle" in route && route.handle !== "filesystem"),
  );

  if (unknown !== undefined) {
    throw new Error(`site-check does not know this kind of route: ${JSON.stringify(unknown)}`);
  }

  return routes.map((route) => ("handle" in route ? route : { ...route, pattern: new RegExp(`^(?:${route.src})$`) }));
}

function send(response: ServerResponse, file: string, headers: Readonly<Record<string, string>>): void {
  response.writeHead(200, {
    ...headers,
    "content-type": CONTENT_TYPES[path.extname(file)] ?? "application/octet-stream",
  });
  createReadStream(file).pipe(response);
}

/** A module for the page, as the browser can read it: without types, its imports as addresses. */
function ownFile(name: string): string {
  if (name === "axe-core") {
    return readFileSync(createRequire(import.meta.url).resolve("axe-core/axe.min.js"), "utf8");
  }

  const source = readFileSync(fileURLToPath(new URL(`in-page/${name}.ts`, import.meta.url)), "utf8");

  return stripTypeScriptTypes(source).replaceAll(/from "#in-page\/([\w-]+)"/g, `from "${OWN_FILES}$1"`);
}

function fileAt(folder: string, pathname: string): string | undefined {
  const file = path.join(folder, decodeURIComponent(pathname));

  return file.startsWith(folder)
    ? [file, path.join(file, "index.html")].find((candidate) =>
        statSync(candidate, { throwIfNoEntry: false })?.isFile(),
      )
    : undefined;
}

async function callFunction(server: ServerFunction, url: URL, request: IncomingMessage): Promise<Response> {
  const headers = new Headers();
  const body: Array<Uint8Array> = [];

  for (const [name, value] of Object.entries(request.headers)) {
    if (value !== undefined && !["connection", "host", "keep-alive"].includes(name)) {
      headers.set(name, String(value));
    }
  }

  for await (const chunk of request) {
    body.push(chunk as Uint8Array);
  }

  return server.fetch(
    new Request(url, {
      headers,
      ...(request.method === undefined ? {} : { method: request.method }),
      ...(body.length === 0 ? {} : { body: Buffer.concat(body) }),
    }),
  );
}

/**
 * A site that answers at `origin` until it is closed.
 *
 * @since 0.0.0
 */
export interface ServedSite {
  readonly close: () => Promise<void>;
  readonly origin: string;
}

/**
 * Starts a server for the build in `output`, a site's `.vercel/output`.
 *
 * @since 0.0.0
 */
export async function serveSite(output: string): Promise<ServedSite> {
  const folder = path.join(output, "static");
  const steps = readSteps(output);
  const { default: server } = (await import(
    pathToFileURL(path.join(output, "functions/__server.func/index.mjs")).href
  )) as { readonly default: ServerFunction };

  async function answer(request: IncomingMessage, response: ServerResponse): Promise<void> {
    const url = new URL(request.url ?? "/", `http://${request.headers.host ?? "localhost"}`);
    const headers: Record<string, string> = {};

    if (url.pathname.startsWith(OWN_FILES) || VERCEL_SCRIPTS.test(url.pathname)) {
      const name = url.pathname.startsWith(OWN_FILES) ? url.pathname.slice(OWN_FILES.length) : undefined;

      response.writeHead(200, { "cache-control": "max-age=3600", "content-type": "text/javascript" });
      response.end(name === undefined ? "" : ownFile(name));

      return;
    }

    for (const step of steps) {
      if ("handle" in step) {
        const file = fileAt(folder, url.pathname);

        if (file !== undefined) {
          send(response, file, headers);

          return;
        }

        continue;
      }

      const match = step.pattern.exec(url.pathname);

      if (match === null) {
        continue;
      }

      for (const [name, value] of Object.entries(step.headers ?? {})) {
        headers[name.toLowerCase()] = value.replaceAll(/\$(\d)/g, (_, group: string) => match[Number(group)] ?? "");
      }

      if (step.status !== undefined && step.continue !== true) {
        const { location } = headers;

        response.writeHead(step.status, {
          ...headers,
          ...(location === undefined ? {} : { location: `${location}${url.search}` }),
        });
        response.end();

        return;
      }

      if (step.dest !== undefined) {
        const answered = await callFunction(server, url, request);

        response.writeHead(answered.status, [...answered.headers].flat());
        response.end(Buffer.from(await answered.arrayBuffer()));

        return;
      }
    }

    response.writeHead(404).end();
  }

  const http = createServer((request, response) => {
    answer(request, response).catch((error: unknown) => {
      console.error(error);
      response.writeHead(500).end();
    });
  });

  await new Promise<void>((resolve) => {
    http.listen(0, "127.0.0.1", resolve);
  });

  const address = http.address();

  if (address === null || typeof address === "string") {
    throw new Error("The server has no port");
  }

  return {
    close: async () => {
      http.closeAllConnections();
      await new Promise((resolve) => {
        http.close(resolve);
      });
    },
    origin: `http://localhost:${String(address.port)}`,
  };
}

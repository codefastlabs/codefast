// @vitest-environment node
import { readFileSync } from "node:fs";
import path from "node:path";

import type { ApiSymbol } from "@internal/docs-api/model";
import { docsApi } from "@internal/docs-api/vite-plugin";
import { renderToStaticMarkup } from "react-dom/server";
import type { ESTree } from "vite";
import { parseSync, Visitor } from "vite";

import { siteDocsDir, siteSources } from "#node/site-sources";
import { ApiSymbolSection } from "#parts/api/api-symbol";
import { PACKAGE_IDS } from "#site/package-ids";

const repoRoot = path.resolve(import.meta.dirname, "../../../..");

/** Reads the API of a package from its source, which on a loaded CI runner can pass the 5 s default. */
const READ_TIMEOUT_MS = 60_000;

const PACKAGES = PACKAGE_IDS.filter((id) => siteSources(siteDocsDir(repoRoot, id)).apiOutline !== undefined);

/** The words of a text in order, each between spaces, so that a run of them is found in a longer one. */
function wordsOf(text: string): string {
  return ` ${[...(text.match(/[\p{L}\p{N}_$]+/gu) ?? []), ""].join(" ")}`;
}

/** The words an export's section shows, without those only a screen reader hears, such as where a link goes. */
function shownWords(symbol: ApiSymbol): string {
  const html = renderToStaticMarkup(<ApiSymbolSection anchor="export" symbol={symbol} />);

  return wordsOf(html.replaceAll(/<span class="sr-only">[^<]*<\/span>|<[^>]*>|&[#\w]+;/g, " "));
}

/**
 * The parts of a doc comment that a page shows in one run each: the description, then what follows each tag. The marks of
 * TSDoc and Markdown are gone from them, and so is what is for the package's maintainers alone.
 */
function partsOf(comment: string): ReadonlyArray<string> {
  const [description = "", ...tagged] = comment
    .replaceAll(/^\s*\*+ ?/gm, "")
    .replaceAll(/^\s*\d+\. |```\w*/gm, "")
    .replaceAll(/\{@link\s+([^\s|}]+)\s*(?:\|\s*)?([^}]*)\}/g, (_link, target: string, text: string) => text || target)
    .replaceAll(/\[([^\]]+)\]\([^)]*\)/g, "$1")
    .split(/^\s*@(?=\w)/m);

  return [
    description,
    ...tagged.filter((part) => !/^privateRemarks\b/.test(part)).map((part) => part.replace(/^\w+/, "")),
  ];
}

/** What a function or a class keeps to itself: a body, or a member no caller may use. */
function hiddenIn(program: ESTree.Program): ReadonlyArray<ESTree.Span> {
  const hidden: Array<ESTree.Span> = [];
  const addMember = (member: ESTree.MethodDefinition | ESTree.PropertyDefinition): void => {
    if (member.key.type === "PrivateIdentifier" || (member.accessibility ?? "public") !== "public") {
      hidden.push(member);
    }
  };

  new Visitor({
    BlockStatement: (body) => {
      hidden.push(body);
    },
    MethodDefinition: addMember,
    PropertyDefinition: addMember,
  }).visit(program);

  return hidden;
}

/** The methods, calls and constructors that types declare. */
function signaturesIn(program: ESTree.Program): ReadonlyArray<ESTree.Span> {
  const signatures: Array<ESTree.Span> = [];
  const add = (signature: ESTree.Span): void => {
    signatures.push(signature);
  };

  new Visitor({
    TSCallSignatureDeclaration: add,
    TSConstructSignatureDeclaration: add,
    TSMethodSignature: add,
  }).visit(program);

  return signatures;
}

function namesOf(declaration: ESTree.Statement | null): ReadonlyArray<string> {
  if (declaration?.type === "VariableDeclaration") {
    return declaration.declarations.flatMap(({ id }) => (id.type === "Identifier" ? id.name : []));
  }

  return declaration !== null && "id" in declaration && declaration.id?.type === "Identifier"
    ? [declaration.id.name]
    : [];
}

/**
 * What a file says of each name it exports, read by a parser the reference has no part in: the parts of every comment, and
 * every method, call and constructor.
 */
function saidIn(file: string): ReadonlyMap<string, ReadonlyArray<string>> {
  const text = readFileSync(file, "utf8");
  const { comments, program } = parseSync(file, text);
  const hidden = hiddenIn(program);
  const signatures = signaturesIn(program);
  const said = new Map<string, ReadonlyArray<string>>();
  let start = 0;

  for (const statement of program.body) {
    const { end } = statement;
    const declaration = statement.type === "ExportNamedDeclaration" ? statement.declaration : statement;
    const isWithin = (span: ESTree.Span): boolean => span.start >= start && span.end <= end;
    const parts = [
      ...comments.filter(isWithin).flatMap((comment) => {
        const next = comment.end + text.slice(comment.end).search(/\S/);
        // Of the comments above a statement, only the one right above it is on it.
        const isOn = comment.end > statement.start || next === statement.start;

        return comment.value.startsWith("*") && isOn && !hidden.some((span) => next >= span.start && next < span.end)
          ? partsOf(comment.value)
          : [];
      }),
      ...signatures
        .filter(isWithin)
        .map((signature) => text.slice(signature.start, signature.end).replaceAll(/\/\*[^]*?\*\/|\/\/.*/g, "")),
    ];

    for (const name of namesOf(declaration)) {
      // The function behind a set of overloads is declared to no caller.
      if (declaration?.type !== "FunctionDeclaration" || !said.has(name)) {
        said.set(name, [...(said.get(name) ?? []), ...parts]);
      }
    }

    start = end;
  }

  for (const statement of program.body) {
    for (const { exported, local } of statement.type === "ExportNamedDeclaration" ? statement.specifiers : []) {
      if ("name" in exported && "name" in local) {
        said.set(exported.name, said.get(local.name) ?? []);
      }
    }
  }

  return said;
}

describe("the API reference", () => {
  it.each(PACKAGES)(
    "shows all that %s says of its exports: every comment, and every overload with its types",
    { timeout: READ_TIMEOUT_MS },
    async (id) => {
      const { apiOutline = "", packageDir } = siteSources(siteDocsDir(repoRoot, id));
      const pages = await docsApi({ fromSource: true, outline: apiOutline, packageDir, repoRoot }).api.pages();
      const symbols = pages.flatMap((page) => page.symbols);
      const lost: Array<string> = [];

      for (const [file, exported] of Map.groupBy(symbols, ({ source }) => source?.path)) {
        // An export passed on from a library has no source here.
        if (file === undefined) {
          continue;
        }

        const said = saidIn(path.join(repoRoot, file));

        for (const symbol of exported) {
          const shown = shownWords(symbol);
          const missing = said.get(symbol.name)?.filter((part) => !shown.includes(wordsOf(part))) ?? [`not in ${file}`];

          lost.push(...missing.map((part) => `${symbol.name}: ${part.trim()}`));
        }
      }

      expect(lost).toEqual([]);
    },
  );
});

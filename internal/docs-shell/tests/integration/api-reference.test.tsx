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
    TSAbstractMethodDefinition: addMember,
  }).visit(program);

  return hidden;
}

/**
 * The methods that types, classes and objects declare. An object of a named type is left out, because a caller sees what
 * the type says of its methods.
 */
function methodsIn(program: ESTree.Program): ReadonlyArray<ESTree.Span> {
  const methods: Array<ESTree.Span> = [];
  const add = (method: ESTree.Span): void => {
    methods.push(method);
  };

  new Visitor({
    MethodDefinition: (method) => {
      if (method.kind === "method") {
        add(method);
      }
    },
    TSAbstractMethodDefinition: add,
    TSMethodSignature: add,
    VariableDeclarator: ({ id, init }) => {
      if (init?.type === "ObjectExpression" && id.type === "Identifier" && !id.typeAnnotation) {
        methods.push(...init.properties.filter((property) => property.type === "Property" && property.method));
      }
    },
  }).visit(program);

  return methods;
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

/** What a file says of an export. */
interface Said {
  /** The parts of every comment, and every method, call and constructor. */
  readonly parts: ReadonlyArray<string>;
  /** The first line of each method that has no comment. */
  readonly silentMethods: ReadonlyArray<string>;
}

/** What a file says of each name it exports, read by a parser the reference has no part in. */
function saidIn(file: string): ReadonlyMap<string, Said> {
  const text = readFileSync(file, "utf8");
  const { comments, program } = parseSync(file, text);
  const hidden = hiddenIn(program);
  const isHidden = (position: number): boolean => hidden.some((span) => position >= span.start && position < span.end);
  const docComments = comments
    .filter((comment) => comment.value.startsWith("*"))
    // The subject of a comment is what follows it.
    .map((comment) => ({ ...comment, subject: comment.end + text.slice(comment.end).search(/\S/) }));
  const subjects = new Set(docComments.map((comment) => comment.subject));
  const signatures = signaturesIn(program);
  const silentMethods = methodsIn(program).filter(({ start }) => !isHidden(start) && !subjects.has(start));
  const said = new Map<string, Said>();
  let start = 0;

  for (const statement of program.body) {
    const { end } = statement;
    const declaration = statement.type === "ExportNamedDeclaration" ? statement.declaration : statement;
    const isWithin = (span: ESTree.Span): boolean => span.start >= start && span.end <= end;
    const parts = [
      ...docComments
        .filter(isWithin)
        // Of the comments above a statement, only the one right above it is on it.
        .filter((comment) => comment.end > statement.start || comment.subject === statement.start)
        .flatMap((comment) => (isHidden(comment.subject) ? [] : partsOf(comment.value))),
      ...signatures
        .filter(isWithin)
        .map((signature) => text.slice(signature.start, signature.end).replaceAll(/\/\*[^]*?\*\/|\/\/.*/g, "")),
    ];
    const silent = silentMethods
      .filter(isWithin)
      .map((method) => text.slice(method.start, method.end).replace(/\n[^]*/, ""));

    for (const name of namesOf(declaration)) {
      const earlier = said.get(name);

      // The function behind a set of overloads is declared to no caller.
      if (declaration?.type !== "FunctionDeclaration" || earlier === undefined) {
        said.set(name, {
          parts: [...(earlier?.parts ?? []), ...parts],
          silentMethods: [...(earlier?.silentMethods ?? []), ...silent],
        });
      }
    }

    start = end;
  }

  for (const statement of program.body) {
    for (const { exported, local } of statement.type === "ExportNamedDeclaration" ? statement.specifiers : []) {
      const renamed = "name" in local ? said.get(local.name) : undefined;

      if ("name" in exported && renamed !== undefined) {
        said.set(exported.name, renamed);
      }
    }
  }

  return said;
}

describe.each(PACKAGES)("the API reference of %s", (id) => {
  const read: Array<{ readonly said: Said; readonly symbol: ApiSymbol }> = [];

  beforeAll(async () => {
    const { apiOutline = "", packageDir } = siteSources(siteDocsDir(repoRoot, id));
    const pages = await docsApi({ fromSource: true, outline: apiOutline, packageDir, repoRoot }).api.pages();
    const symbols = pages.flatMap((page) => page.symbols);

    for (const [file, exported] of Map.groupBy(symbols, ({ source }) => source?.path)) {
      // An export passed on from a library has no source here.
      if (file !== undefined) {
        const said = saidIn(path.join(repoRoot, file));

        read.push(
          ...exported.map((symbol) => ({
            said: said.get(symbol.name) ?? { parts: [`not in ${file}`], silentMethods: [] },
            symbol,
          })),
        );
      }
    }
  }, READ_TIMEOUT_MS);

  it("shows all that the source says of an export: every comment, and every overload with its types", () => {
    const lost = read.flatMap(({ said, symbol }) => {
      const shown = shownWords(symbol);

      return said.parts
        .filter((part) => !shown.includes(wordsOf(part)))
        .map((part) => `${symbol.name}: ${part.trim()}`);
    });

    expect(lost).toEqual([]);
  });

  it("finds a comment on every method of an export", () => {
    const silent = read.flatMap(({ said, symbol }) => said.silentMethods.map((method) => `${symbol.name}: ${method}`));

    expect(silent).toEqual([]);
  });
});

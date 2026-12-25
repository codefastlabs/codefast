/** Reads a package's exports from its emitted `.d.ts` files with the TypeScript 7 type server. */

import { readFileSync, realpathSync } from "node:fs";
import path from "node:path";

import { SyntaxKind } from "typescript/ast";
import type { Node, SourceFile } from "typescript/ast";
import {
  isGetAccessorDeclaration,
  isMethodDeclaration,
  isMethodSignatureDeclaration,
  isPropertyDeclaration,
  isPropertySignatureDeclaration,
  isTypeAliasDeclaration,
  isTypeLiteralNode,
} from "typescript/ast/is";
import { createFileSystemLayer } from "typescript/fs";
import { API, ModuleKind, ModuleResolutionKind, ScriptTarget, SymbolFlags } from "typescript/sync";
import type { Checker, Project, Symbol as TypeSymbol } from "typescript/sync";

import { EMPTY_COMMENT, isInternalComment, lastDocComment, parseComment } from "#comment";
import { emitDeclarations } from "#declarations";
import type { FileOverlay } from "#declarations";
import type { ApiKind, ApiMember, ApiSymbol } from "#model";
import { loadDeclarationMap } from "#source-map";
import type { LineMapper } from "#source-map";

/**
 * An interface, class or object type with more members than this shows `{ … }` in its signature; the member table lists them.
 *
 * @since 0.0.0
 */
export const COLLAPSE_MEMBERS = 4;

/**
 * Options for {@link extractPackage}.
 *
 * @since 0.0.0
 */
export interface ExtractOptions {
  /** `package.json#exports` keys whose `types` targets are read; defaults to the root entry. */
  readonly entries?: ReadonlyArray<string> | undefined;
  /**
   * Whether to emit the declarations from `src/` for this call, in memory, instead of reading the built ones, so a dev
   * server shows the source as it is and needs no build.
   */
  readonly fromSource?: boolean | undefined;
  /** Absolute path of the package directory; its `dist/` must be built, unless `fromSource` is set. */
  readonly packageDir: string;
  /** Absolute path that source locations are relative to, usually the repository root. */
  readonly repoRoot: string;
}

/**
 * An exported symbol, with the emitted module it is declared in.
 *
 * @since 0.0.0
 */
export interface ExtractedSymbol extends ApiSymbol {
  /** The emitted module, relative to the package's declaration root and without extension (`container/container`). */
  readonly module: string;
}

/**
 * What {@link extractPackage} reads from a package.
 *
 * @since 0.0.0
 */
export interface ExtractedPackage {
  readonly name: string;
  /** Every exported name but the `@internal` ones, in the order the entries export them. */
  readonly symbols: ReadonlyArray<ExtractedSymbol>;
  readonly version: string;
}

interface PackageJson {
  readonly exports?: Readonly<Record<string, unknown>> | undefined;
  readonly name: string;
  readonly version: string;
}

/**
 * Reads every export of the given entries from the package's emitted declarations.
 *
 * @remarks
 * The type server runs on a program that lists only the entry files, so it reads exactly what a consumer resolves: the
 * `types` targets in `dist/`, never `src/`. With `fromSource` those targets are emitted first and laid over `dist/` in
 * memory, and the workspace packages they import resolve to source.
 *
 * @throws Error when an entry is missing from `package.json#exports` or its declaration file was not built.
 *
 * @since 0.0.0
 */
export function extractPackage(options: ExtractOptions): ExtractedPackage {
  const packageDir = realpathSync(options.packageDir);
  const api = new API({ cwd: packageDir });

  try {
    const fromSource = options.fromSource === true;
    const overlay: FileOverlay = fromSource ? emitDeclarations(api, packageDir) : new Map();
    const manifest = JSON.parse(readFileSync(path.join(packageDir, "package.json"), "utf8")) as PackageJson;
    const entries = (options.entries ?? ["."]).map((entry) => ({
      file: typesTarget(manifest, packageDir, entry, overlay),
      importPath: `${manifest.name}${entry.slice(1)}`,
    }));
    const { operation } = api.createSnapshot({
      createPrograms: [
        {
          compilerOptions: {
            // The overlaid manifest has no `source`, so only the workspace packages this one imports resolve to source.
            customConditions: fromSource ? ["source"] : [],
            lib: ["lib.esnext.d.ts", "lib.esnext.decorators.d.ts", "lib.esnext.disposable.d.ts"],
            module: ModuleKind.NodeNext,
            moduleResolution: ModuleResolutionKind.NodeNext,
            noEmit: true,
            skipLibCheck: true,
            strict: true,
            target: ScriptTarget.ESNext,
            types: [],
          },
          rootFiles: entries.map((entry) => entry.file),
        },
      ],
      fileSystem: createFileSystemLayer([...overlay]),
    });
    const project = operation.createdPrograms[0].getProject();
    const reader = new SymbolReader(project, packageDir, path.resolve(options.repoRoot), overlay);
    const symbols = new Map<string, ExtractedSymbol>();

    for (const entry of entries) {
      for (const symbol of reader.exportsOf(entry.file, entry.importPath)) {
        if (!symbols.has(symbol.name)) {
          symbols.set(symbol.name, symbol);
        }
      }
    }

    return { name: manifest.name, symbols: [...symbols.values()], version: manifest.version };
  } finally {
    api.close();
  }
}

function typesTarget(manifest: PackageJson, packageDir: string, entry: string, overlay: FileOverlay): string {
  const target = manifest.exports?.[entry];
  const types =
    typeof target === "string" ? target : (target as Readonly<Record<string, unknown>> | undefined)?.["types"];

  if (typeof types !== "string" || !types.endsWith(".d.ts")) {
    throw new Error(`docs-api: ${manifest.name} has no "types" target for the "${entry}" export`);
  }

  const file = path.join(packageDir, types);

  if (overlay.has(file)) {
    return file;
  }

  try {
    return realpathSync(file);
  } catch {
    throw new Error(`docs-api: ${path.relative(packageDir, file)} is missing; build ${manifest.name} first`);
  }
}

const DECLARATION_KINDS: ReadonlyMap<SyntaxKind, ApiKind> = new Map([
  [SyntaxKind.ClassDeclaration, "class"],
  [SyntaxKind.EnumDeclaration, "enum"],
  [SyntaxKind.FunctionDeclaration, "function"],
  [SyntaxKind.InterfaceDeclaration, "interface"],
  [SyntaxKind.ModuleDeclaration, "namespace"],
  [SyntaxKind.TypeAliasDeclaration, "type"],
  [SyntaxKind.VariableDeclaration, "const"],
]);

interface Declaration {
  readonly kind: ApiKind;
  /** The statement that carries the comment and the `export` keyword. */
  readonly statement: Node;
}

class SymbolReader {
  readonly #checker: Checker;
  readonly #declarationRoot: string;
  readonly #lineMaps = new Map<string, LineMapper | undefined>();
  readonly #overlay: FileOverlay;
  readonly #packageDir: string;
  readonly #project: Project;
  readonly #repoRoot: string;

  constructor(project: Project, packageDir: string, repoRoot: string, overlay: FileOverlay) {
    this.#checker = project.checker;
    this.#declarationRoot = path.join(packageDir, "dist");
    this.#overlay = overlay;
    this.#packageDir = packageDir;
    this.#project = project;
    this.#repoRoot = repoRoot;
  }

  exportsOf(entryFile: string, importPath: string): ReadonlyArray<ExtractedSymbol> {
    const sourceFile = this.#project.program.getSourceFile(entryFile);
    const moduleSymbol = sourceFile === undefined ? undefined : this.#checker.getSymbolAtLocation(sourceFile);

    if (moduleSymbol === undefined) {
      throw new Error(`docs-api: the type server could not read ${entryFile}`);
    }

    return this.#checker
      .getExportsOfModule(moduleSymbol)
      .map((exported) => this.#read(exported.name, this.#target(exported), importPath))
      .filter((symbol) => symbol !== undefined);
  }

  #target(symbol: TypeSymbol): TypeSymbol {
    return symbol.flags & SymbolFlags.Alias ? this.#checker.getAliasedSymbol(symbol) : symbol;
  }

  #read(name: string, symbol: TypeSymbol, importPath: string): ExtractedSymbol | undefined {
    const declarations = symbol.declarations
      .map((handle) => handle.resolve(this.#project))
      .filter((node) => node !== undefined)
      .map((node) => toDeclaration(node))
      .filter((declaration) => declaration !== undefined);
    const first = declarations[0];

    if (
      first === undefined ||
      declarations.some((declaration) => isInternalComment(leadingDocComment(declaration.statement)))
    ) {
      return undefined;
    }

    const file = first.statement.getSourceFile();
    const comment =
      declarations
        .map((declaration) => parseComment(leadingDocComment(declaration.statement)))
        .find((parsed) => parsed.summary.length > 0 || parsed.since !== undefined) ?? EMPTY_COMMENT;
    const members = declarations.some(hasMembers) ? this.#members(name, symbol) : [];

    return {
      comment,
      declaredIn: toPosix(path.relative(this.#packageDir, file.fileName)),
      importPath,
      kinds: [...new Set(declarations.map((declaration) => declaration.kind))],
      members,
      module: toPosix(path.relative(this.#declarationRoot, file.fileName)).replace(/\.d\.ts$/, ""),
      name,
      signature: declarations
        .map((declaration) => signatureOf(declaration, members.length > COLLAPSE_MEMBERS))
        .join("\n"),
      source: this.#sourceOf(first.statement),
    };
  }

  #members(owner: string, symbol: TypeSymbol): ReadonlyArray<ApiMember> {
    const properties = this.#checker.getPropertiesOfType(this.#checker.getDeclaredTypeOfSymbol(symbol));
    const own: Array<ApiMember> = [];
    const inherited: Array<ApiMember> = [];

    for (const property of properties) {
      const parent = property.getParent()?.name;
      const inheritedFrom =
        parent === undefined || parent === owner || parent === OBJECT_TYPE_NAME ? undefined : parent;

      for (const handle of property.declarations) {
        const node = handle.resolve(this.#project);

        if (node === undefined || !this.#declaresHere(node)) {
          continue;
        }

        const signature = stripComments(node.getText(node.getSourceFile())).replace(/;$/, "");

        if (/^(?:private|protected)\b/.test(signature) || signature.startsWith("#")) {
          continue;
        }

        const shape = memberShape(node);

        if (shape === undefined) {
          continue;
        }

        const comment = parseComment(leadingDocComment(node));

        (inheritedFrom === undefined ? own : inherited).push({
          ...shape,
          inheritedFrom,
          optional: (property.flags & SymbolFlags.Optional) !== 0,
          readonly: /^(?:(?:public|static|abstract|declare)\s+)*readonly\b/.test(signature),
          remarks: comment.remarks,
          signature,
          summary: comment.summary,
        });
      }
    }

    return [...own, ...inherited];
  }

  /**
   * Whether the package's own declarations hold the node, so a member a dependency declares, such as every DOM
   * attribute a component inherits from React, stays with its type in the signature instead of the member table.
   */
  #declaresHere(node: Node): boolean {
    const relative = path.relative(this.#declarationRoot, node.getSourceFile().fileName);

    return !relative.startsWith("..") && !path.isAbsolute(relative);
  }

  #sourceOf(statement: Node): ApiSymbol["source"] {
    const file = statement.getSourceFile();
    let mapper = this.#lineMaps.get(file.fileName);

    if (!this.#lineMaps.has(file.fileName)) {
      mapper = loadDeclarationMap(file.fileName, this.#overlay);
      this.#lineMaps.set(file.fileName, mapper);
    }

    const mapped = mapper?.(lineOf(file, statement.getStart(file)));

    return mapped === undefined
      ? undefined
      : { line: mapped.line, path: toPosix(path.relative(this.#repoRoot, mapped.file)) };
  }
}

/** What the checker calls the symbol of an object type written in place, such as the right side of a type alias. */
const OBJECT_TYPE_NAME = "__type";

/** Whether a declaration has members to list: an interface, a class, or an alias of an object type. */
function hasMembers({ kind, statement }: Declaration): boolean {
  return (
    kind === "interface" || kind === "class" || (isTypeAliasDeclaration(statement) && isTypeLiteralNode(statement.type))
  );
}

function memberShape(node: Node): Pick<ApiMember, "kind" | "name" | "parameters" | "type"> | undefined {
  const file = node.getSourceFile();

  if (isMethodSignatureDeclaration(node) || isMethodDeclaration(node)) {
    const parameters = node.parameters
      .map(
        (parameter) =>
          `${parameter.dotDotDotToken === undefined ? "" : "..."}${parameter.name.getText(file)}${
            parameter.questionToken === undefined && parameter.initializer === undefined ? "" : "?"
          }`,
      )
      .join(", ");

    return { kind: "method", name: node.name.getText(file), parameters, type: node.type?.getText(file) ?? "" };
  }

  if (isPropertySignatureDeclaration(node) || isPropertyDeclaration(node) || isGetAccessorDeclaration(node)) {
    return { kind: "property", name: node.name.getText(file), type: node.type?.getText(file) ?? "" };
  }

  return undefined;
}

function toDeclaration(node: Node): Declaration | undefined {
  const kind = DECLARATION_KINDS.get(node.kind);

  if (kind === undefined) {
    return undefined;
  }

  // A `const` is declared inside a list inside a statement; the statement carries the comment and modifiers.
  return { kind, statement: kind === "const" ? node.parent.parent : node };
}

function leadingDocComment(node: Node): string | undefined {
  const file = node.getSourceFile();

  return lastDocComment(file.text.slice(node.pos, node.getStart(file)));
}

function signatureOf(declaration: Declaration, collapse: boolean): string {
  const text = stripComments(declaration.statement.getText(declaration.statement.getSourceFile())).replace(
    /^export\s+/,
    "",
  );

  if (!collapse) {
    return text;
  }

  const bodyStart = text.indexOf(" {\n");

  return bodyStart === -1 ? text : `${text.slice(0, bodyStart)} { … }`;
}

/**
 * Removes the doc comments a declaration's text carries for its members, with the lines they sat on.
 *
 * @since 0.0.0
 */
export function stripComments(text: string): string {
  return text.replace(/^[ \t]*\/\*\*[\s\S]*?\*\/[ \t]*\r?\n/gm, "").replace(/\/\*\*[\s\S]*?\*\/\s*/g, "");
}

function lineOf(file: SourceFile, position: number): number {
  let line = 0;
  let index = file.text.indexOf("\n");

  while (index !== -1 && index < position) {
    line += 1;
    index = file.text.indexOf("\n", index + 1);
  }

  return line;
}

function toPosix(file: string): string {
  return file.split(path.sep).join("/");
}

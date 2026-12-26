/** Type probe that resolves what each part of a props intersection is, and which props a spread can hold. */

import type { Expression, Node, SourceFile, TypeNode } from "typescript/ast";
import type { Checker, Type } from "typescript/sync";

import type { PropsSpread } from "#audit/props/domain/contested-prop";
import type { ConstituentKind, IntersectionPart } from "#audit/props/domain/props-intersection";
import type { AppError } from "#core/errors";
import type { Result } from "#core/result";
import { ok } from "#core/result";
import { loadTypeServer, loadTypeServerSyntax } from "#core/type-server";

/**
 * What the type checker says of one file; nothing resolves when no project types the file.
 */
interface PropsTypes {
  /** Returns the kind of each intersection part, in the order given. */
  kindsOf(parts: ReadonlyArray<IntersectionPart>): Array<ConstituentKind>;
  /** Returns whether a spread can hold a prop, or `undefined` when its type did not resolve. */
  canHold(spread: PropsSpread, name: string): boolean | undefined;
}

/**
 * A whole-run type probe backing `audit:props`, bound to one type server.
 *
 * @since 0.15.0
 */
export interface PropsTypeProbe {
  forFile(filePath: string): PropsTypes;
  dispose(): void;
}

// ── Type inspection ──────────────────────────────────────────────────────────────────────────────────────────────────

/** True when a type argument leaves a mapped type's keys unknown until instantiation. */
function isGenericArgument(type: Type, mappedFlag: number): boolean {
  if (type.isTypeParameter() || type.isIndexType()) {
    return true;
  }
  if (type.isUnionType() || type.isIntersectionType()) {
    return (type.getTypes() ?? []).some((part) => isGenericArgument(part, mappedFlag));
  }
  return isGenericMappedType(type, mappedFlag);
}

/** True for a mapped type over a type parameter (`Partial<T>`, `Omit<T, K>`), whose members are not statically known. */
function isGenericMappedType(type: Type, mappedFlag: number): boolean {
  return (
    type.isObjectType() &&
    (type.objectFlags & mappedFlag) !== 0 &&
    type.getAliasTypeArguments().some((argument) => isGenericArgument(argument, mappedFlag))
  );
}

/** Classifies a resolved part by whether an interface may extend it — TypeScript's own valid-base-type rule. */
function kindOfType(type: Type, mappedFlag: number): ConstituentKind {
  if (type.isErrorType()) {
    return "unresolved";
  }
  if (type.isUnionType()) {
    return "union";
  }
  if (type.isTypeParameter() || isGenericMappedType(type, mappedFlag)) {
    return "type-parameter";
  }
  if (type.isIntersectionType()) {
    const kinds = (type.getTypes() ?? []).map((part) => kindOfType(part, mappedFlag));
    return kinds.includes("unresolved") ? "unresolved" : (kinds.find((kind) => kind !== "object") ?? "object");
  }
  return type.isObjectType() ? "object" : "other";
}

/** True when a prop can be passed: a member of a union that has it is enough, and one typed `never` is there to forbid it. */
function canHoldProp(checker: Checker, type: Type, name: string, emptyFlags: number): boolean {
  if (type.isUnionType()) {
    return (type.getTypes() ?? []).some((part) => canHoldProp(checker, part, name, emptyFlags));
  }
  const property = checker.getPropertyOfType(type, name);
  const propertyType = property === undefined ? undefined : checker.getTypeOfSymbol(property);
  return propertyType !== undefined && (propertyType.flags & emptyFlags) === 0;
}

// ── Probe lifecycle ──────────────────────────────────────────────────────────────────────────────────────────────────

/**
 * Creates a type probe over the native TypeScript type server for `audit:props`, or the error when it cannot load.
 *
 * @since 0.15.0
 */
export async function createPropsTypeProbe(): Promise<Result<PropsTypeProbe, AppError>> {
  const loadedSync = await loadTypeServer("audit:props");
  if (!loadedSync.ok) {
    return loadedSync;
  }
  const loadedSyntax = await loadTypeServerSyntax("audit:props");
  if (!loadedSyntax.ok) {
    return loadedSyntax;
  }
  const sync = loadedSync.value;
  const syntax = loadedSyntax.value;
  const api = new sync.API();
  const mappedFlag = sync.ObjectFlags.Mapped;
  const emptyFlags = sync.TypeFlags.Never | sync.TypeFlags.Undefined;

  /** Indexes every intersection part and every spread in a file by its span, the key oxc reports it under. */
  function indexNodes(sourceFile: SourceFile): { parts: Map<string, TypeNode>; spreads: Map<string, Expression> } {
    const parts = new Map<string, TypeNode>();
    const spreads = new Map<string, Expression>();
    const spanOf = (node: Node): string => `${node.getStart(sourceFile)}:${node.end}`;
    const visit = (node: Node): void => {
      if (syntax.isIntersectionTypeNode(node)) {
        for (const part of node.types) {
          parts.set(spanOf(part), part);
        }
      }
      if (syntax.isJsxSpreadAttribute(node)) {
        spreads.set(spanOf(node.expression), node.expression);
      }
      node.forEachChild(visit);
    };
    sourceFile.forEachChild(visit);
    return { parts, spreads };
  }

  function typesOf(checker: Checker, sourceFile: SourceFile): PropsTypes {
    const nodes = indexNodes(sourceFile);
    return {
      kindsOf: (parts) =>
        parts.map(({ start, end }) => {
          const node = nodes.parts.get(`${start}:${end}`);
          const type = node === undefined ? undefined : checker.getTypeFromTypeNode(node);
          return type === undefined ? "unresolved" : kindOfType(type, mappedFlag);
        }),
      canHold({ start, end }, name) {
        const node = nodes.spreads.get(`${start}:${end}`);
        const type = node === undefined ? undefined : checker.getTypeAtLocation(node);
        return type === undefined || type.isErrorType() ? undefined : canHoldProp(checker, type, name, emptyFlags);
      },
    };
  }

  return ok({
    forFile(filePath) {
      const project = api.createSnapshot({ openFiles: [filePath] }).getDefaultProjectForFile(filePath);
      const sourceFile = project?.program.getSourceFile(filePath);
      if (project === undefined || sourceFile === undefined) {
        return { kindsOf: (parts) => parts.map(() => "unresolved"), canHold: () => undefined };
      }
      return typesOf(project.checker, sourceFile);
    },
    dispose() {
      api.close();
    },
  });
}

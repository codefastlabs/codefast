import { Badge } from "@codefast/ui/badge";
import type { ApiSymbol } from "@internal/docs-api/model";
import { Fragment } from "react";
import type { JSX, ReactNode } from "react";

import { ApiBlocks, ApiReference } from "#parts/api/api-blocks";
import { CommentDetails, Deprecation, TypeParameters } from "#parts/api/comment-details";
import { MemberList } from "#parts/api/member-list";
import { PropertyTable } from "#parts/api/property-table";
import { CodeBlock } from "#parts/code/code-block";
import { CodePre } from "#parts/code/code-pre";
import { CAPTION_CODE_CLASS, INLINE_CODE_CLASS } from "#parts/code/code-styles";
import { ExternalLinkLabel } from "#parts/external-link-label";

/**
 * Which library declares the members at the end of the table, said once instead of on each row.
 */
function LibraryNote({ symbol }: { readonly symbol: ApiSymbol }): JSX.Element | null {
  const first = symbol.members.find((member) => member.library !== undefined);

  if (first === undefined) {
    return null;
  }

  const declared = symbol.members.flatMap((member) => member.library ?? []);
  const libraries = [...new Set(declared)];

  return (
    <p className="text-sm text-muted-foreground">
      {declared.length === symbol.members.length ? (
        "Declared by "
      ) : (
        <>
          <code className={INLINE_CODE_CLASS}>{first.name}</code>{" "}
          {declared.length === 1 ? "is" : "and the rows after it are"} declared by{" "}
        </>
      )}
      {libraries.map((library, index) => (
        <Fragment key={library}>
          {index === 0 ? "" : index === libraries.length - 1 ? " and " : ", "}
          <code className={INLINE_CODE_CLASS}>{library}</code>
        </Fragment>
      ))}
      .
    </p>
  );
}

/**
 * The libraries that declare too many of a type's members to list: how many each has, and where it documents them.
 */
function UnlistedLibraries({ symbol }: { readonly symbol: ApiSymbol }): JSX.Element | null {
  return symbol.libraries === undefined ? null : (
    <>
      {symbol.libraries.map(({ homepage, memberCount, name }) => (
        <p key={name} className="text-sm text-muted-foreground">
          {symbol.members.length === 0 ? "Takes" : "Also takes"} {memberCount} properties that{" "}
          <code className={INLINE_CODE_CLASS}>{name}</code> declares
          {homepage === undefined ? (
            "."
          ) : (
            <>
              ; see{" "}
              <a className="font-medium text-primary underline underline-offset-4" href={homepage}>
                its documentation
                <ExternalLinkLabel />
              </a>
              .
            </>
          )}
        </p>
      ))}
    </>
  );
}

function declarationKind({ kinds }: ApiSymbol): "class" | "interface" | "type" {
  if (kinds.includes("class")) {
    return "class";
  }

  return kinds.includes("interface") ? "interface" : "type";
}

/**
 * The members of a type, with what says where they come from right under them.
 */
function Members({ children, symbol }: { readonly children: ReactNode; readonly symbol: ApiSymbol }): JSX.Element {
  const { members, name } = symbol;

  if (members.length === 0) {
    return <>{children}</>;
  }

  return members.some(({ kind }) => kind === "method") ? (
    <>
      <MemberList members={members} />
      {children}
    </>
  ) : (
    <PropertyTable members={members} name={name} owner={`${declarationKind(symbol)} ${name}`}>
      {children}
    </PropertyTable>
  );
}

/**
 * For a name declared both as an interface and as a constant, the companion pattern: what each half is, and the type of
 * the constant, read from its declaration.
 */
function CompanionNote({ symbol }: { readonly symbol: ApiSymbol }): JSX.Element | null {
  const valueType = new RegExp(`declare const ${symbol.name}: ([^;=]+)`).exec(symbol.signature)?.[1]?.trim();

  if (!symbol.kinds.includes("interface") || !symbol.kinds.includes("const") || valueType === undefined) {
    return null;
  }

  return (
    <p className="text-sm text-muted-foreground">
      The name is both an interface and a value: <code className={INLINE_CODE_CLASS}>interface {symbol.name}</code> is
      the instance surface, and the <code className={INLINE_CODE_CLASS}>{symbol.name}</code> constant is the factory,
      typed <ApiReference name={valueType} />.
    </p>
  );
}

/**
 * One export on an API page: its name, kinds and version, description, signature, members, and the rest of its comment.
 *
 * @since 0.0.1
 */
export function ApiSymbolSection({
  anchor,
  showsImport = false,
  symbol,
}: {
  readonly anchor: string;
  /** Whether to name what the export is imported from, for a page whose exports come from several subpaths. */
  readonly showsImport?: boolean | undefined;
  readonly symbol: ApiSymbol;
}): JSX.Element {
  const { comment } = symbol;

  return (
    <section aria-labelledby={anchor} className="flex flex-col gap-3 border-border pt-6 not-first:border-t first:pt-0">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
        <h2
          className="scroll-mt-[calc(var(--header-height)+1.5rem)] font-mono text-xl font-semibold wrap-anywhere"
          id={anchor}
        >
          {symbol.name}
        </h2>
        <Badge variant="secondary">{symbol.kinds.join(" + ")}</Badge>
        {comment.since === undefined ? null : (
          <span className="text-xs text-muted-foreground">Since {comment.since}</span>
        )}
      </div>
      <Deprecation comment={comment} />
      <ApiBlocks blocks={comment.summary} className="leading-7 text-pretty" />
      <CodeBlock code={symbol.signature} copyLabel="Copy signature" label="ts">
        <CodePre aria-label={`${symbol.name} signature, scrollable code`}>
          {symbol.signatureHtml === undefined ? (
            <code>{symbol.signature}</code>
          ) : (
            <code className="shiki" dangerouslySetInnerHTML={{ __html: symbol.signatureHtml }} />
          )}
        </CodePre>
      </CodeBlock>
      <TypeParameters comment={comment} />
      <Members symbol={symbol}>
        <LibraryNote symbol={symbol} />
        <UnlistedLibraries symbol={symbol} />
      </Members>
      <CommentDetails comment={comment} />
      <CompanionNote symbol={symbol} />
      <p className="text-xs text-muted-foreground">
        {showsImport ? (
          <>
            Imported from <code className={CAPTION_CODE_CLASS}>{symbol.importPath}</code> · declared in{" "}
          </>
        ) : (
          "Declared in "
        )}
        <code className={CAPTION_CODE_CLASS}>{symbol.declaredIn}</code>
      </p>
    </section>
  );
}

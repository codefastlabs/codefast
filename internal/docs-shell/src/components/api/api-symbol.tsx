import { Badge } from "@codefast/ui/badge";
import type { ApiMember, ApiSymbol } from "@internal/docs-api/model";
import { hasDefaults } from "@internal/docs-api/props";
import { Fragment } from "react";
import type { JSX, ReactNode } from "react";

import { CAPTION_CODE_CLASS, CODE_PRE_CLASS } from "#code-styles";
import { ApiBlocks } from "#components/api/api-blocks";
import { Condition, DefaultCell, RequiredMark } from "#components/api/member-cells";
import { ExternalLinkLabel } from "#components/external-link-label";
import { ScrollRegion } from "#components/scroll-region";
import { CELL_CODE_CLASS, MobileLabel, StackedTable } from "#components/stacked-table";
import { CodeBlock } from "#tags/code-block";

function memberLabel(member: ApiMember): string {
  return member.kind === "method" ? `${member.name}(${member.parameters ?? ""})` : member.name;
}

/**
 * One row per member name: an overloaded method shows its last, most general signature, where its first overload sits.
 */
function collapseOverloads(members: ReadonlyArray<ApiMember>): Array<ApiMember> {
  const byName = new Map<string, ApiMember>();

  for (const member of members) {
    byName.set(member.name, member);
  }

  return [...byName.values()];
}

function Inherited({ member }: { readonly member: ApiMember }): JSX.Element | null {
  return member.inheritedFrom === undefined ? null : (
    <>
      {" "}
      <span className="text-xs text-muted-foreground">from {member.inheritedFrom}</span>
    </>
  );
}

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
          <code className={CELL_CODE_CLASS}>{first.name}</code>{" "}
          {declared.length === 1 ? "is" : "and the rows after it are"} declared by{" "}
        </>
      )}
      {libraries.map((library, index) => (
        <Fragment key={library}>
          {index === 0 ? "" : index === libraries.length - 1 ? " and " : ", "}
          <code className={CELL_CODE_CLASS}>{library}</code>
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
          <code className={CELL_CODE_CLASS}>{name}</code> declares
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
 * The members of a type, interface or class: "Member / Returns" when it has methods, else "Property / Type / Default /
 * Description", without the defaults when no property has one.
 *
 * @remarks An optional property says so; a required one says so too beside optional ones, so no row is left unmarked.
 */
function MemberTable({ symbol }: { readonly symbol: ApiSymbol }): JSX.Element | null {
  if (symbol.members.length === 0) {
    return null;
  }

  const kind = declarationKind(symbol);
  const owner = `${kind} ${symbol.name}`;

  if (symbol.members.some((member) => member.kind === "method")) {
    return (
      <StackedTable titled label={`${symbol.name} members`}>
        <caption className="sr-only">
          Members of the {symbol.name} {kind}
        </caption>
        <thead>
          <tr>
            <th>
              Member of <code className="font-mono">{owner}</code>
            </th>
            <th>Returns</th>
          </tr>
        </thead>
        <tbody>
          {collapseOverloads(symbol.members).map((member) => (
            <tr key={member.name}>
              <td>
                <code className={CELL_CODE_CLASS}>{memberLabel(member)}</code>
                <Condition member={member} />
                <Inherited member={member} />
              </td>
              <td>
                <MobileLabel>Returns</MobileLabel>
                <code className={CELL_CODE_CLASS}>
                  {member.readonly ? "readonly " : ""}
                  {member.type || "—"}
                </code>
              </td>
            </tr>
          ))}
        </tbody>
      </StackedTable>
    );
  }

  const remarked = symbol.members.filter((member) => member.remarks !== undefined);
  const defaults = hasDefaults(symbol.members);
  const marksRequired = symbol.members.some((member) => member.optional);

  return (
    <>
      <StackedTable label={`${symbol.name} properties`}>
        <caption className="sr-only">Properties of {owner}</caption>
        <thead>
          <tr>
            <th>Property</th>
            <th>Type</th>
            {defaults ? <th>Default</th> : null}
            <th>Description</th>
          </tr>
        </thead>
        <tbody>
          {symbol.members.map((member) => (
            <tr key={member.name}>
              <td>
                <code className={CELL_CODE_CLASS}>{member.name}</code>
                {marksRequired && !member.optional ? <RequiredMark /> : null}
                {member.optional || member.readonly ? (
                  <>
                    {" "}
                    <span className="text-xs text-muted-foreground">
                      {[member.optional ? "optional" : "", member.readonly ? "readonly" : ""]
                        .filter(Boolean)
                        .join(", ")}
                    </span>
                  </>
                ) : null}
                <Condition member={member} />
                <Inherited member={member} />
              </td>
              <td>
                <MobileLabel>Type</MobileLabel>
                <code className={CELL_CODE_CLASS}>{member.type || "—"}</code>
              </td>
              {defaults ? <DefaultCell member={member} /> : null}
              <td>
                <MobileLabel>Description</MobileLabel>
                {member.summary.length === 0 ? "—" : <ApiBlocks blocks={member.summary} className="text-pretty" />}
              </td>
            </tr>
          ))}
        </tbody>
      </StackedTable>
      {remarked.map((member) => (
        <Labelled
          key={member.name}
          label={remarked.length === 1 && symbol.members.length === 1 ? "Remarks" : `Remarks on ${member.name}`}
        >
          <ApiBlocks blocks={member.remarks ?? []} />
        </Labelled>
      ))}
    </>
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
      The name is both an interface and a value: <code className={CELL_CODE_CLASS}>interface {symbol.name}</code> is the
      instance surface, and the <code className={CELL_CODE_CLASS}>{symbol.name}</code> constant is the factory, typed{" "}
      <code className={CELL_CODE_CLASS}>{valueType}</code>.
    </p>
  );
}

function Labelled({ children, label }: { readonly children: ReactNode; readonly label: string }): JSX.Element {
  return (
    <div className="flex flex-col gap-1 border-s-2 border-border ps-3 text-sm">
      <span className="text-xs font-medium text-muted-foreground">{label}</span>
      {children}
    </div>
  );
}

/**
 * One export on an API page: its name, kinds and version, summary, signature, members, and the rest of its TSDoc.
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
    <section aria-labelledby={anchor} className="flex flex-col gap-3 border-t border-border pt-6">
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
      {comment.deprecated === undefined ? null : (
        <Labelled label="Deprecated">
          <ApiBlocks blocks={comment.deprecated} />
        </Labelled>
      )}
      <ApiBlocks blocks={comment.summary} className="leading-7 text-pretty" />
      <CodeBlock code={symbol.signature} label="ts">
        {symbol.signatureHtml === undefined ? (
          <ScrollRegion as="pre" aria-label={`${symbol.name} signature, scrollable code`} className={CODE_PRE_CLASS}>
            <code>{symbol.signature}</code>
          </ScrollRegion>
        ) : (
          <div
            className="[&_pre]:overflow-x-auto [&_pre]:p-4 [&_pre]:font-mono [&_pre]:text-sm [&_pre]:leading-6"
            dangerouslySetInnerHTML={{ __html: symbol.signatureHtml }}
          />
        )}
      </CodeBlock>
      <MemberTable symbol={symbol} />
      <LibraryNote symbol={symbol} />
      <UnlistedLibraries symbol={symbol} />
      {comment.params.length === 0 ? null : (
        <StackedTable label={`${symbol.name} parameters`}>
          <caption className="sr-only">Parameters of {symbol.name}</caption>
          <thead>
            <tr>
              <th>Parameter</th>
              <th>Description</th>
            </tr>
          </thead>
          <tbody>
            {comment.params.map((param) => (
              <tr key={param.name}>
                <td>
                  <code className={CELL_CODE_CLASS}>{param.name}</code>
                </td>
                <td>
                  <MobileLabel>Description</MobileLabel>
                  {param.content.length === 0 ? "—" : <ApiBlocks blocks={param.content} />}
                </td>
              </tr>
            ))}
          </tbody>
        </StackedTable>
      )}
      {comment.returns === undefined ? null : (
        <Labelled label="Returns">
          <ApiBlocks blocks={comment.returns} />
        </Labelled>
      )}
      {comment.throws.map((blocks, index) => (
        <Labelled key={`throws-${String(index)}`} label="Throws">
          <ApiBlocks blocks={blocks} />
        </Labelled>
      ))}
      {comment.remarks === undefined ? null : (
        <Labelled label="Remarks">
          <ApiBlocks blocks={comment.remarks} />
        </Labelled>
      )}
      {comment.examples.map((blocks, index) => (
        <Labelled key={`example-${String(index)}`} label="Example">
          <ApiBlocks blocks={blocks} />
        </Labelled>
      ))}
      {comment.see.length === 0 ? null : (
        <Labelled label="See also">
          {comment.see.map((blocks, index) => (
            <ApiBlocks key={index} blocks={blocks} />
          ))}
        </Labelled>
      )}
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

import { Badge } from "@codefast/ui/badge";
import type { ApiMember, ApiSymbol } from "@internal/docs-api/model";
import type { JSX, ReactNode } from "react";

import { CAPTION_CODE_CLASS, CODE_PRE_CLASS } from "#code-styles";
import { ApiBlocks } from "#components/api/api-blocks";
import { ScrollRegion } from "#components/scroll-region";
import { CodeBlock } from "#tags/code-block";

const TABLE_CLASS =
  "w-full text-sm [&_tbody_tr]:hover:bg-muted/50 [&_td]:border-t [&_td]:border-border [&_td]:p-2 [&_td]:align-top [&_th]:h-10 [&_th]:px-2 [&_th]:text-start [&_th]:font-medium [&_th]:whitespace-nowrap [&_thead+tbody_tr:first-child_td]:border-t-0 max-md:[&_tbody_tr]:block max-md:[&_tbody_tr]:border-t max-md:[&_tbody_tr]:border-border max-md:[&_tbody_tr]:py-2 max-md:[&_td]:block max-md:[&_td]:border-0 max-md:[&_td]:py-0.5 max-md:[&_thead]:hidden max-md:[&_tbody_tr:first-child]:border-0";
// A cell keeps an identifier whole and the table scrolls; only a phone, where rows stack, breaks inside one.
const CELL_CODE = "font-mono text-[0.875em] max-md:wrap-anywhere";

function MobileLabel({ children }: { readonly children: ReactNode }): JSX.Element {
  return <span className="me-2 text-xs text-muted-foreground md:hidden">{children}</span>;
}

function TableFrame({ children, label }: { readonly children: ReactNode; readonly label: string }): JSX.Element {
  return (
    <ScrollRegion
      as="section"
      aria-label={`${label}, scrolls sideways`}
      className="overflow-x-auto rounded-lg border border-border"
    >
      <table className={TABLE_CLASS}>{children}</table>
    </ScrollRegion>
  );
}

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
    <span className="ms-1.5 text-xs text-muted-foreground">from {member.inheritedFrom}</span>
  );
}

/**
 * The members of an interface or class: "Member / Returns" when it has methods, else "Property / Type / Description".
 */
function MemberTable({ symbol }: { readonly symbol: ApiSymbol }): JSX.Element | null {
  if (symbol.members.length === 0) {
    return null;
  }

  const owner = symbol.kinds.includes("class") ? `class ${symbol.name}` : `interface ${symbol.name}`;

  if (symbol.members.some((member) => member.kind === "method")) {
    return (
      <TableFrame label={`${symbol.name} members`}>
        <caption className="sr-only">
          Members of the {symbol.name} {symbol.kinds.includes("class") ? "class" : "interface"}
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
                <code className={CELL_CODE}>{memberLabel(member)}</code>
                <Inherited member={member} />
              </td>
              <td>
                <MobileLabel>Returns</MobileLabel>
                <code className={CELL_CODE}>
                  {member.readonly ? "readonly " : ""}
                  {member.type || "—"}
                </code>
              </td>
            </tr>
          ))}
        </tbody>
      </TableFrame>
    );
  }

  const remarked = symbol.members.filter((member) => member.remarks !== undefined);

  return (
    <>
      <TableFrame label={`${symbol.name} properties`}>
        <caption className="sr-only">Properties of {owner}</caption>
        <thead>
          <tr>
            <th>Property</th>
            <th>Type</th>
            <th>Description</th>
          </tr>
        </thead>
        <tbody>
          {symbol.members.map((member) => (
            <tr key={member.name}>
              <td>
                <code className={CELL_CODE}>{member.name}</code>
                {member.optional || member.readonly ? (
                  <span className="ms-1.5 text-xs text-muted-foreground">
                    {[member.optional ? "optional" : "", member.readonly ? "readonly" : ""].filter(Boolean).join(", ")}
                  </span>
                ) : null}
                <Inherited member={member} />
              </td>
              <td>
                <MobileLabel>Type</MobileLabel>
                <code className={CELL_CODE}>{member.type || "—"}</code>
              </td>
              <td className="text-muted-foreground">
                <ApiBlocks blocks={member.summary} className="text-pretty" />
              </td>
            </tr>
          ))}
        </tbody>
      </TableFrame>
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
      The name is both an interface and a value: <code className={CELL_CODE}>interface {symbol.name}</code> is the
      instance surface, and the <code className={CELL_CODE}>{symbol.name}</code> constant is the factory, typed{" "}
      <code className={CELL_CODE}>{valueType}</code>.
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
  symbol,
}: {
  readonly anchor: string;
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
      <CodeBlock className="my-0" code={symbol.signature} label="ts">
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
      {comment.params.length === 0 ? null : (
        <TableFrame label={`${symbol.name} parameters`}>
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
                  <code className={CELL_CODE}>{param.name}</code>
                </td>
                <td className="text-muted-foreground">
                  <ApiBlocks blocks={param.content} />
                </td>
              </tr>
            ))}
          </tbody>
        </TableFrame>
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
        Declared in <code className={CAPTION_CODE_CLASS}>{symbol.declaredIn}</code>
      </p>
    </section>
  );
}

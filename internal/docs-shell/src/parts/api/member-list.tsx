import type { ApiMember } from "@internal/docs-api/model";
import { Fragment } from "react";
import type { CSSProperties, JSX } from "react";

import { ApiBlocks, ApiReference } from "#parts/api/api-blocks";
import { CommentDetails, Deprecation, TypeParameters } from "#parts/api/comment-details";
import { Condition } from "#parts/api/member-cells";

/** A line too long for the screen goes on four characters further in than it starts, at `--in`. */
const SIGNATURE_CLASS =
  "block font-mono text-[0.875em] leading-5 wrap-anywhere whitespace-pre-wrap [&>span]:block [&>span]:ps-[calc(var(--in,0ch)+4ch)] [&>span]:-indent-[calc(var(--in,0ch)+4ch)]";

/** A member's declaration, with its name standing out from the words before it and the types after it. */
function Signature({ signature }: Pick<ApiMember, "signature">): JSX.Element {
  const [first = "", ...lines] = signature.split("\n");
  const [, modifiers, name, rest] = /^((?:[a-z]+ (?!=))*)([^\s(<?!:]+)(.*)$/.exec(first) ?? [];

  return (
    <code className={SIGNATURE_CLASS}>
      <span>
        {modifiers}
        <b className="font-semibold">{name}</b>
        {rest}
      </span>
      {lines.map((line, index) => {
        const indent = line.search(/\S/);

        return (
          <span key={index} style={indent > 0 ? ({ "--in": `${String(indent)}ch` } as CSSProperties) : undefined}>
            {line}
          </span>
        );
      })}
    </code>
  );
}

/**
 * The members of a type that has methods, each under its signature as declared, with what its comment says. The
 * overloads of a method share an item, and what another type declares comes last, under that type's name.
 *
 * @since 0.0.0
 */
export function MemberList({ members }: { readonly members: ReadonlyArray<ApiMember> }): JSX.Element {
  return (
    <div className="min-w-0 rounded-lg border border-border text-sm [&>h3]:border-b [&>h3]:border-border [&>h3]:px-2 [&>h3]:font-medium max-md:[&>h3]:px-3 [&>ul+h3]:border-t">
      <h3 className="py-2.5">Members</h3>
      {[...Map.groupBy(members, ({ inheritedFrom }) => inheritedFrom)].map(([base, declared]) => (
        <Fragment key={base ?? ""}>
          {base === undefined ? null : (
            <h3 className="bg-muted/50 py-1.5">
              From <ApiReference name={base} />
            </h3>
          )}
          <ul className="divide-y divide-border" role="list">
            {[...Map.groupBy(declared, ({ name }) => name)].map(([name, overloads]) => (
              <li key={name} className="flex flex-col gap-2 px-2 py-2.5 max-md:px-3">
                {overloads.map((member) => (
                  <div key={member.signature} className="flex flex-col gap-2 [&>code+p]:-mt-1">
                    <Signature signature={member.signature} />
                    <Condition member={member} />
                    <Deprecation comment={member} />
                    <ApiBlocks blocks={member.summary} />
                    <TypeParameters comment={member} />
                    <CommentDetails comment={member} />
                  </div>
                ))}
              </li>
            ))}
          </ul>
        </Fragment>
      ))}
    </div>
  );
}

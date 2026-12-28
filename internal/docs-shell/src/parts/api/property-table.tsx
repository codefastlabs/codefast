import type { ApiMember } from "@internal/docs-api/model";
import { hasDefaults } from "@internal/docs-api/props";
import { Fragment } from "react";
import type { JSX, ReactNode } from "react";

import { ApiBlocks } from "#parts/api/api-blocks";
import { CommentDetails, Deprecation, TypeParameters } from "#parts/api/comment-details";
import { Condition, DefaultCell, EmptyCell, RequiredMark } from "#parts/api/member-cells";
import { CELL_CODE_CLASS, MobileLabel, StackedTable } from "#parts/stacked-table";

/** What a property's row says beside its name, such as "optional, readonly" or "from Resolver". */
function Aside({ children }: { readonly children: ReactNode }): JSX.Element {
  return (
    <>
      {" "}
      <span className="text-xs text-muted-foreground">{children}</span>
    </>
  );
}

/**
 * The properties of a type that has no methods: "Property / Type / Default / Description", without the defaults when no
 * property has one. What a comment says beyond its description comes below the table, under the property's name.
 *
 * @remarks An optional property says so; a required one says so too beside optional ones, so no row is left unmarked.
 *
 * @since 0.0.0
 */
export function PropertyTable({
  children,
  members,
  name,
  owner,
}: {
  /** What is said of the table as a whole, right under it. */
  readonly children?: ReactNode | undefined;
  readonly members: ReadonlyArray<ApiMember>;
  /** The type's name. */
  readonly name: string;
  /** The type's name after its kind, as in "interface ContainerOptions". */
  readonly owner: string;
}): JSX.Element {
  const defaults = hasDefaults(members);
  const marksRequired = members.some((member) => member.optional);

  return (
    <>
      <StackedTable label={`${name} properties`}>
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
          {members.map((member) => {
            const flags = [member.optional ? "optional" : "", member.readonly ? "readonly" : ""].filter(Boolean);

            return (
              <tr key={member.name}>
                <td>
                  <code className={CELL_CODE_CLASS}>{member.name}</code>
                  {marksRequired && !member.optional ? <RequiredMark /> : null}
                  {flags.length === 0 ? null : <Aside>{flags.join(", ")}</Aside>}
                  <Condition member={member} />
                  {member.inheritedFrom === undefined ? null : <Aside>from {member.inheritedFrom}</Aside>}
                </td>
                <td>
                  <MobileLabel>Type</MobileLabel>
                  <code className={CELL_CODE_CLASS}>{member.type}</code>
                </td>
                {defaults ? <DefaultCell member={member} /> : null}
                {member.summary.length === 0 ? (
                  <EmptyCell />
                ) : (
                  <td>
                    <MobileLabel>Description</MobileLabel>
                    <ApiBlocks blocks={member.summary} />
                  </td>
                )}
              </tr>
            );
          })}
        </tbody>
      </StackedTable>
      {children}
      {members.map((member) => (
        <Fragment key={member.name}>
          <Deprecation comment={member} property={member.name} />
          <TypeParameters comment={member} property={member.name} />
          <CommentDetails comment={member} property={member.name} />
        </Fragment>
      ))}
    </>
  );
}

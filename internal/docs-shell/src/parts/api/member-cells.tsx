import { cn } from "@codefast/ui/lib/utils";
import type { ApiMember } from "@internal/docs-api/model";
import type { JSX } from "react";

import { useMessages } from "#messages/context";
import { CELL_CODE_CLASS, MobileLabel } from "#parts/stacked-table";

/**
 * What a member needs, when only some sides of a union take it: "when type is "single"".
 *
 * @since 0.0.1
 */
export function Condition({ member }: { readonly member: Pick<ApiMember, "condition"> }): JSX.Element | null {
  const { props } = useMessages();

  return member.condition === undefined ? null : (
    <>
      {" "}
      <span className="inline-block text-xs font-normal text-muted-foreground">
        {props.when(member.condition.member, member.condition.values)}
      </span>
    </>
  );
}

/**
 * The mark of a member that must be given, for a table most of whose members may be left out.
 *
 * @since 0.0.1
 */
export function RequiredMark(): JSX.Element {
  const { props } = useMessages();

  return (
    <>
      {" "}
      <span className="ms-0.5 text-xs font-medium">{props.required}</span>
    </>
  );
}

/**
 * A cell with nothing to say: a dash, read out as "None", whose line a phone's card leaves out.
 *
 * @since 0.0.0
 */
export function EmptyCell(): JSX.Element {
  const { props } = useMessages();

  return (
    <td data-empty="">
      <span aria-hidden className="text-muted-foreground">
        —
      </span>
      <span className="sr-only">{props.none}</span>
    </td>
  );
}

/**
 * The cell of a member's default, empty without one.
 *
 * @since 0.0.1
 */
export function DefaultCell({
  className,
  member,
}: {
  /** Classes for the default itself, such as one that keeps it on one line. */
  readonly className?: string | undefined;
  readonly member: Pick<ApiMember, "defaultValue">;
}): JSX.Element {
  const { props } = useMessages();

  return member.defaultValue === undefined ? (
    <EmptyCell />
  ) : (
    <td>
      <MobileLabel>{props.default}</MobileLabel>
      <code className={cn(CELL_CODE_CLASS, className)}>{member.defaultValue}</code>
    </td>
  );
}

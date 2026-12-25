import { cn } from "@codefast/ui/lib/utils";
import type { ApiMember } from "@internal/docs-api/model";
import type { JSX } from "react";

import { CELL_CODE_CLASS, MobileLabel } from "#components/stacked-table";

/**
 * What a member needs, when only some sides of a union take it: "when type is "single"".
 *
 * @since 0.0.1
 */
export function Condition({ member }: { readonly member: Pick<ApiMember, "condition"> }): JSX.Element | null {
  return member.condition === undefined ? null : (
    <>
      {" "}
      <span className="inline-block text-xs font-normal text-muted-foreground">
        when {member.condition.member} is {member.condition.values.join(" or ")}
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
  return (
    <>
      {" "}
      <span className="ms-0.5 text-xs font-medium">required</span>
    </>
  );
}

/**
 * The cell of a member's default: a dash without one, whose line a phone's card leaves out.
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
  return member.defaultValue === undefined ? (
    <td data-empty="">
      <span aria-hidden className="text-muted-foreground">
        —
      </span>
      <span className="sr-only">None</span>
    </td>
  ) : (
    <td>
      <MobileLabel>Default</MobileLabel>
      <code className={cn(CELL_CODE_CLASS, className)}>{member.defaultValue}</code>
    </td>
  );
}

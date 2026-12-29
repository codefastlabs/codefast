import { Alert, AlertDescription, AlertTitle } from "@codefast/ui/alert";
import { cn } from "@codefast/ui/lib/utils";
import type { TagProps } from "@internal/docs-content/vocabulary";
import { InfoIcon, TriangleAlertIcon } from "lucide-react";
import type { JSX, ReactNode } from "react";

import { useMessages } from "#messages/context";

/**
 * Props for {@link Callout}.
 *
 * @since 0.0.1
 */
export interface CalloutProps extends TagProps<"Callout"> {
  readonly children?: ReactNode;
}

/**
 * A static note beside the prose: `role="note"`, never `alert`, so nothing is announced on page load.
 *
 * @since 0.0.1
 */
export function Callout({ children, title, type = "note" }: CalloutProps): JSX.Element {
  const { callout } = useMessages();
  const isWarning = type === "warning";

  return (
    <Alert
      className={cn(isWarning && "border-warning/40 text-warning *:data-[slot=alert-description]:text-foreground")}
      data-callout={type}
      role="note"
    >
      {isWarning ? <TriangleAlertIcon aria-hidden /> : <InfoIcon aria-hidden />}
      {/* The icon and the color say it only to the eye. */}
      {isWarning ? <span className="sr-only">{callout.warning}</span> : null}
      {title === undefined ? null : <AlertTitle>{title}</AlertTitle>}
      <AlertDescription className="[&_p]:leading-6">{children}</AlertDescription>
    </Alert>
  );
}

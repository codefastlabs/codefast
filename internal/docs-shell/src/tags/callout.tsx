import { Alert, AlertDescription, AlertTitle } from "@codefast/ui/alert";
import { cn } from "@codefast/ui/lib/utils";
import type { TagProps } from "@internal/docs-content/vocabulary";
import { CircleAlertIcon, InfoIcon, LightbulbIcon, TriangleAlertIcon } from "lucide-react";
import type { JSX, ReactNode } from "react";

/**
 * Props for {@link Callout}.
 *
 * @since 0.0.1
 */
export interface CalloutProps extends TagProps<"Callout"> {
  readonly children?: ReactNode;
}

const ICONS = { danger: CircleAlertIcon, note: InfoIcon, tip: LightbulbIcon, warning: TriangleAlertIcon } as const;

/**
 * A static note beside the prose: `role="note"`, never `alert`, so nothing is announced on page load.
 *
 * @since 0.0.1
 */
export function Callout({ children, title, type = "note" }: CalloutProps): JSX.Element {
  const Icon = ICONS[type];

  return (
    <Alert
      className={cn(
        "not-prose my-6",
        type === "tip" && "border-success/30 text-success *:data-[slot=alert-description]:text-foreground",
        type === "warning" && "border-warning/40 text-warning *:data-[slot=alert-description]:text-foreground",
      )}
      data-callout={type}
      role="note"
      variant={type === "danger" ? "destructive" : "default"}
    >
      <Icon aria-hidden />
      {title === undefined ? null : <AlertTitle>{title}</AlertTitle>}
      <AlertDescription className="[&_p]:leading-6">{children}</AlertDescription>
    </Alert>
  );
}

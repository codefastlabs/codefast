import type { TagProps } from "@internal/docs-content/vocabulary";
import { Link } from "@tanstack/react-router";
import type { JSX } from "react";

/**
 * Props for {@link Feature}.
 */
export type FeatureProps = TagProps<"Feature">;

/**
 * One feature of a {@link FeatureGrid}; with `href` the whole card links to the page that explains it.
 */
export function Feature({ description, href, title }: FeatureProps): JSX.Element {
  const body = (
    <>
      <span className="font-medium text-foreground">{title}</span>
      <span className="text-sm leading-6 text-muted-foreground">{description}</span>
    </>
  );

  return (
    <li className="flex">
      {href === undefined ? (
        <div className="flex w-full flex-col gap-1.5 rounded-xl border border-border p-5">{body}</div>
      ) : (
        <Link
          className="flex w-full flex-col gap-1.5 rounded-xl border border-border p-5 transition-colors hover:bg-muted focus-visible:outline-2 focus-visible:outline-ring"
          to={href}
        >
          {body}
        </Link>
      )}
    </li>
  );
}

import { cn } from "@codefast/ui/lib/utils";
import type { TagProps } from "@internal/docs-content/vocabulary";
import { Link } from "@tanstack/react-router";
import { slug } from "github-slugger";
import { ArrowRightIcon } from "lucide-react";
import type { ComponentType, JSX, ReactElement, ReactNode } from "react";
import { Children, isValidElement } from "react";

import { usePageLayout } from "#home-context";

/**
 * Props for {@link Section}.
 */
export interface SectionProps extends TagProps<"Section"> {
  readonly children?: ReactNode;
}

/**
 * What a tag inside a `Section` may add to the section's header: a line of the intro drawn from data or from the tag's
 * props, or a control at the header's end, such as a filter. Each part renders with the props the tag was given.
 */
export interface SectionParts<Props extends object = Record<string, never>> {
  readonly headerEnd?: ComponentType<Props> | undefined;
  readonly intro?: ComponentType<Props> | undefined;
}

function partOf(child: ReactElement<object>, key: keyof SectionParts): ComponentType | undefined {
  const { props, type } = child;
  const part: unknown = typeof type === "function" && key in type ? Reflect.get(type, key) : undefined;

  if (typeof part !== "function") {
    return undefined;
  }

  const Part = part as ComponentType<object>;

  return function SectionPart(): ReactNode {
    return <Part {...props} />;
  };
}

function partsOf(child: ReactNode): SectionParts<object> {
  if (!isValidElement<object>(child)) {
    return {};
  }

  return { headerEnd: partOf(child, "headerEnd"), intro: partOf(child, "intro") };
}

/**
 * The id a section's heading takes: its title as GitHub slugs it, so a page links it as `#<slug>`.
 */
export function sectionId(title: string): string {
  return slug(title);
}

/**
 * One section of a home or standalone page: its title, the paragraph that opens it as the intro, an optional "more"
 * link at the header's end, then the rest.
 *
 * @remarks
 * On a home, sections are divided by a rule; on a standalone page they stack in its column.
 */
export function Section({ children, href, label, title }: SectionProps): JSX.Element {
  const { layout } = usePageLayout("Section");
  const id = sectionId(title);
  const items = Children.toArray(children);
  const first = items[0];
  const intro = isValidElement(first) && first.type === "p" ? first : undefined;
  const rest = intro === undefined ? items : items.slice(1);
  const parts = rest.map(partsOf);
  const Intro = parts.find((part) => part.intro !== undefined)?.intro;
  const HeaderEnd = parts.find((part) => part.headerEnd !== undefined)?.headerEnd;
  const home = layout === "home";

  return (
    <section
      aria-labelledby={id}
      className={cn(
        "flex flex-col [&>h3]:text-lg [&>h3]:font-semibold [&>h3:not(:nth-child(2))]:mt-3",
        home ? "gap-8 border-t border-border py-16 max-md:py-10" : "gap-5",
      )}
    >
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="flex max-w-[680px] min-w-0 flex-col gap-2">
          <h2 className="text-2xl font-semibold tracking-tight" id={id}>
            {title}
          </h2>
          {Intro === undefined && intro === undefined ? null : (
            <div className="max-w-[65ch] text-base text-muted-foreground [&_a]:text-primary [&_a]:underline [&_a]:underline-offset-4">
              {Intro === undefined ? null : <Intro />}
              {intro}
            </div>
          )}
        </div>
        {HeaderEnd === undefined ? null : <HeaderEnd />}
        {href === undefined || label === undefined ? null : (
          <Link
            className="inline-flex items-center gap-1.5 text-sm font-medium text-primary hover:underline hover:underline-offset-4 max-md:min-h-11"
            to={href}
          >
            {label}
            <ArrowRightIcon aria-hidden className="size-3.5 rtl:-scale-x-100" />
          </Link>
        )}
      </div>
      {rest}
    </section>
  );
}

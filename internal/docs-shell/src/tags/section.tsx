import { cn } from "@codefast/ui/lib/utils";
import type { TagProps } from "@internal/docs-content/vocabulary";
import { slug } from "github-slugger";
import { ArrowRightIcon } from "lucide-react";
import type { ComponentType, JSX, ReactElement, ReactNode } from "react";
import { Children, isValidElement } from "react";

import { SiteLink } from "#components/site-link";
import { usePageLayout } from "#home-context";
import { ComponentSource } from "#tags/component-source";
import { ConsentFigure } from "#tags/consent-figure";
import { Example } from "#tags/example";

/**
 * Props for {@link Section}.
 *
 * @since 0.0.1
 */
export interface SectionProps extends TagProps<"Section"> {
  readonly children?: ReactNode;
}

/**
 * What a tag inside a `Section` may add to the section's header: a line of the intro drawn from data or from the tag's
 * props, or a control at the header's end, such as a filter. Each part renders with the props the tag was given.
 *
 * @since 0.0.1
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
 *
 * @since 0.0.1
 */
export function sectionId(title: string): string {
  return slug(title);
}

const CODE_TAGS: ReadonlyArray<unknown> = [ComponentSource, Example];

/** The tags a home section sets beside its text when it holds exactly one of them. */
const ASIDE_TAGS: ReadonlyArray<unknown> = [...CODE_TAGS, ConsentFigure];

function isElementOf(child: ReactNode, types: ReadonlyArray<unknown>): child is ReactElement {
  return isValidElement(child) && types.includes(child.type);
}

/** Whether `child` is a paragraph or a list, which a home section may set beside its one code tag or figure. */
function isText(child: ReactNode): boolean {
  return isElementOf(child, ["ol", "p", "ul"]);
}

/** Inline code in a section's own text, drawn as `INLINE_CODE_CLASS` draws it elsewhere. */
const TEXT_CODE_CLASS =
  "[&_code]:rounded-sm [&_code]:bg-muted [&_code]:px-1 [&_code]:py-0.5 [&_code]:font-mono [&_code]:text-[0.875em]";

/** A section's title, which clears the sticky header when a link scrolls to it. */
const TITLE_CLASS = "scroll-mt-[calc(var(--header-height)+1.5rem)] text-2xl font-semibold tracking-tight";

const TEXT_CLASS = cn(
  TEXT_CODE_CLASS,
  "flex max-w-[65ch] flex-col gap-2 text-base text-muted-foreground [&_a]:text-primary [&_a]:underline [&_a]:underline-offset-4 [&_ul]:flex [&_ul]:list-disc [&_ul]:flex-col [&_ul]:gap-1 [&_ul]:ps-4 [&_ul]:text-sm [&_ul]:text-foreground",
);

/** A paragraph after a home section's content, which holds a link drawn as the "more" link is. */
const CLOSING_CLASS =
  "[&>p]:text-sm [&>p_a]:hit-area [&>p_a]:font-medium [&>p_a]:text-primary [&>p_a:hover]:underline [&>p_a:hover]:underline-offset-4";

function MoreLink({ href, label }: { readonly href: string; readonly label: string }): JSX.Element {
  return (
    <SiteLink
      className="hit-area inline-flex items-center gap-1.5 text-sm font-medium text-primary hover:underline hover:underline-offset-4"
      to={href}
    >
      {label}
      <ArrowRightIcon aria-hidden className="size-3.5 rtl:-scale-x-100" />
    </SiteLink>
  );
}

/**
 * A section that holds one piece of code or one figure: a card with the title, the text before it and the "more" link on
 * one side and the piece on the other, stacked on a narrow screen, and what follows it under the card.
 */
function SplitSection({
  after,
  aside,
  before,
  href,
  id,
  label,
  title,
}: {
  readonly after: ReadonlyArray<ReactNode>;
  readonly aside: ReactNode;
  readonly before: ReadonlyArray<ReactNode>;
  readonly href?: string | undefined;
  readonly id: string;
  readonly label?: string | undefined;
  readonly title: string;
}): JSX.Element {
  return (
    <section aria-labelledby={id} className="flex flex-col gap-8 border-t border-border py-16 max-md:py-10">
      <div className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,380px),1fr))] items-center gap-x-8 gap-y-6 rounded-xl border border-border bg-card p-6">
        <div className="flex min-w-0 flex-col gap-2">
          <h2 className={TITLE_CLASS} id={id}>
            {title}
          </h2>
          {before.length === 0 ? null : <div className={TEXT_CLASS}>{before}</div>}
          {href === undefined || label === undefined ? null : (
            <div>
              <MoreLink href={href} label={label} />
            </div>
          )}
        </div>
        <div className="min-w-0">{aside}</div>
      </div>
      {after.length === 0 ? null : <div className={TEXT_CLASS}>{after}</div>}
    </section>
  );
}

/**
 * One section of a home or standalone page: its title, the paragraph that opens it as the intro, an optional "more"
 * link at the header's end, then the rest.
 *
 * @remarks
 * On a home, sections are divided by a rule; on a standalone page they stack in its column. On a home, a section whose
 * text comes with one code tag (`ComponentSource`, `Example`) or one `ConsentFigure` is drawn as a card with that piece
 * beside the text before it and the "more" link under that text, as the `Hero` moves its code tag beside the title; text
 * after the piece sits under the card. A section whose content is several code tags sets them side by side, as many as
 * fit.
 *
 * @since 0.0.1
 */
export function Section({ children, href, label, title }: SectionProps): JSX.Element {
  const { layout } = usePageLayout("Section");
  const id = sectionId(title);
  const items = Children.toArray(children);
  const first = items[0];
  const intro = isValidElement(first) && first.type === "p" ? first : undefined;
  const rest = intro === undefined ? items : items.slice(1);
  const at = items.findIndex((item) => isElementOf(item, ASIDE_TAGS));

  if (layout === "home" && at !== -1 && items.every((item, index) => index === at || isText(item))) {
    return (
      <SplitSection
        after={items.slice(at + 1)}
        aside={items[at]}
        before={items.slice(0, at)}
        href={href}
        id={id}
        label={label}
        title={title}
      />
    );
  }

  const home = layout === "home";
  const codes = home && rest.length > 1 && rest.every((item) => isElementOf(item, CODE_TAGS));
  const parts = rest.map(partsOf);
  const Intro = parts.find((part) => part.intro !== undefined)?.intro;
  const HeaderEnd = parts.find((part) => part.headerEnd !== undefined)?.headerEnd;

  return (
    <section
      aria-labelledby={id}
      className={cn(
        "flex flex-col [&>h3]:text-lg [&>h3]:font-semibold [&>h3:not(:nth-child(2))]:mt-3",
        home ? cn(CLOSING_CLASS, "gap-8 border-t border-border py-16 max-md:py-10") : "gap-5",
      )}
    >
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="flex max-w-[680px] min-w-0 flex-col gap-2">
          <h2 className={TITLE_CLASS} id={id}>
            {title}
          </h2>
          {Intro === undefined && intro === undefined ? null : (
            <div
              className={cn(
                TEXT_CODE_CLASS,
                "max-w-[65ch] text-base text-muted-foreground [&_a]:text-primary [&_a]:underline [&_a]:underline-offset-4",
              )}
            >
              {Intro === undefined ? null : <Intro />}
              {intro}
            </div>
          )}
        </div>
        {HeaderEnd === undefined ? null : <HeaderEnd />}
        {href === undefined || label === undefined ? null : <MoreLink href={href} label={label} />}
      </div>
      {codes ? (
        <div className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,520px),1fr))] items-start gap-4">{rest}</div>
      ) : (
        rest
      )}
    </section>
  );
}

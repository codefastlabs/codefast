import { Badge } from "@codefast/ui/badge";
import { cn } from "@codefast/ui/lib/utils";
import type { TocEntry } from "@internal/docs-content/manifest";
import type { JSX, ReactNode } from "react";

import type { DocsBreadcrumbProps } from "#components/docs-breadcrumb";
import { DocsBreadcrumb } from "#components/docs-breadcrumb";
import { DocsLayout } from "#components/docs-layout";
import { TableOfContentsPopover, TableOfContentsRail } from "#components/table-of-contents";
import { UntranslatedNote } from "#components/untranslated-note";
import { useMessages } from "#messages/context";
import { useSite } from "#site-context";
import { withInlineCode } from "#tags/feature";

interface TitleBlockProps {
  /** The exports the page covers, as badges under the lead. */
  readonly concepts?: ReadonlyArray<string> | undefined;
  /** The line above the title, such as the kind of a guide. */
  readonly eyebrow?: string | undefined;
  /** The language of the title and the lead, where it is not the shell's: that of a page with no translation yet. */
  readonly lang?: string | undefined;
  /** What the page is about, with `backtick` spans set as code. */
  readonly lead: string;
  readonly title: string;
  /** Widens the article to 780px and tightens the title block, for a page of component previews. */
  readonly wide?: boolean | undefined;
}

function TitleBlock({ concepts, eyebrow, lang, lead, title, wide }: TitleBlockProps): JSX.Element {
  const messages = useMessages();

  return (
    <header className={cn("flex flex-col", wide ? "gap-2.5" : "gap-3")}>
      {eyebrow === undefined ? null : (
        <p className="text-xs font-medium text-muted-foreground" data-pagefind-ignore="">
          {eyebrow}
        </p>
      )}
      <h1 className="text-3xl font-semibold tracking-tight text-balance" lang={lang}>
        {title}
      </h1>
      <p className="text-lg text-pretty text-muted-foreground" lang={lang}>
        {withInlineCode(lead)}
      </p>
      {concepts === undefined ? null : (
        <ul aria-label={messages.page.concepts} className="flex flex-wrap gap-1.5">
          {concepts.map((concept) => (
            <li key={concept}>
              <Badge className="font-mono" variant="outline">
                {concept}
              </Badge>
            </li>
          ))}
        </ul>
      )}
    </header>
  );
}

/**
 * Props for {@link DocsFrame}.
 *
 * @since 0.0.1
 */
export interface DocsFrameProps extends TitleBlockProps {
  /** The page's body, under its title and lead. */
  readonly children: ReactNode;
  /** Where "Edit on GitHub" goes: the file the page is made from. */
  readonly editUrl: string;
  /** Where the folders of `section` lead, in the same order. */
  readonly folderUrls?: DocsBreadcrumbProps["folderUrls"];
  /** The sidebar's navigation, where the page has one of its own in place of the site's. */
  readonly nav?: ReactNode;
  /** The titles of the folders above the page, for its breadcrumb; the search lists the page under the first. */
  readonly section: ReadonlyArray<string>;
  readonly toc: ReadonlyArray<TocEntry>;
}

/**
 * Everything around the body of a docs page: the sidebar and the main landmark, the phone bar, the article under its
 * breadcrumb and its title, 720px wide or 780px when `wide`, and the TOC rail. A page with no translation yet says so
 * above its title.
 *
 * @since 0.0.1
 */
export function DocsFrame({
  children,
  concepts,
  editUrl,
  eyebrow,
  folderUrls,
  lang,
  lead,
  nav,
  section,
  title,
  toc,
  wide,
}: DocsFrameProps): JSX.Element {
  const { config } = useSite();
  const crumbs = { lang, section, title };

  return (
    <DocsLayout nav={nav}>
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Below 1280px the outline folds into this bar; below 768px the breadcrumb moves into it too. */}
        <div
          className="flex min-h-11 items-center justify-between gap-2 border-b border-border ps-4 pe-2 md:justify-end xl:hidden"
          data-pagefind-ignore=""
        >
          <DocsBreadcrumb className="min-w-0 py-2 md:hidden" folderUrls={folderUrls} page={crumbs} withoutRoot />
          <TableOfContentsPopover editUrl={editUrl} lang={lang} toc={toc} />
        </div>
        <div className="flex min-w-0 flex-1">
          <article
            className="flex min-w-0 flex-1 justify-center px-4 pt-6 pb-12 md:px-12 md:pt-8 md:pb-18"
            data-pagefind-body=""
            data-pagefind-meta={`site:${config.id}`}
          >
            {/* Pagefind reads one literal `key:value` per attribute; a second pair after a comma joins the first's value. */}
            {section[0] === undefined ? null : <span data-pagefind-meta={`section:${section[0]}`} hidden />}
            <div className={cn("flex w-full min-w-0 flex-col gap-5", wide ? "max-w-[780px]" : "max-w-[720px]")}>
              <div className="max-md:hidden" data-pagefind-ignore="">
                <DocsBreadcrumb folderUrls={folderUrls} page={crumbs} />
              </div>
              {lang === undefined ? null : <UntranslatedNote />}
              <TitleBlock concepts={concepts} eyebrow={eyebrow} lang={lang} lead={lead} title={title} wide={wide} />
              {children}
            </div>
          </article>
          <TableOfContentsRail editUrl={editUrl} lang={lang} toc={toc} />
        </div>
      </div>
    </DocsLayout>
  );
}

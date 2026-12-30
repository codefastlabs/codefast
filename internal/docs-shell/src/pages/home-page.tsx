import { cn } from "@codefast/ui/lib/utils";
import type { ManifestPage } from "@internal/docs-content/manifest";
import type { JSX } from "react";

import { PageBoundary } from "#frame/page-boundary";
import { PageContent } from "#frame/page-content";
import { PageMain } from "#frame/page-main";
import { UntranslatedNote } from "#frame/untranslated-note";
import { PageBody } from "#parts/english-content";
import { useSite } from "#site/site-context";
import { homeComponents } from "#tags/home-components";

/**
 * Props for {@link HomePage}.
 *
 * @since 0.0.1
 */
export interface HomePageProps {
  readonly page: ManifestPage;
}

interface NoteProps extends HomePageProps {
  /** The width of the page's own column, which the note keeps to. */
  readonly className: string;
}

/** The note over a page with no translation yet. */
function Note({ className, page }: NoteProps): JSX.Element | null {
  return page.lang === undefined ? null : (
    <div className={cn("mx-auto w-full px-6 pt-6 max-md:px-4", className)}>
      <UntranslatedNote />
    </div>
  );
}

/**
 * A site's home: its authored `index.mdx` across the page's full width, a `Hero` titled with the page's front matter,
 * then `Section`s divided by rules.
 *
 * @since 0.0.1
 */
export function HomePage({ page }: HomePageProps): JSX.Element {
  const { config } = useSite();

  return (
    <PageBoundary slug={page.slug}>
      <PageMain>
        <Note className="max-w-[1440px]" page={page} />
        <PageBody page={page}>
          <article
            className="mx-auto flex w-full max-w-[1440px] flex-col px-6 max-md:px-4 [&>section:last-child]:pb-24"
            data-pagefind-body=""
            data-pagefind-meta={`site:${config.id}`}
          >
            <PageContent components={homeComponents} layout="home" page={page} />
          </article>
        </PageBody>
      </PageMain>
    </PageBoundary>
  );
}

/**
 * Props for {@link StandalonePage}.
 *
 * @since 0.0.3
 */
export interface StandalonePageProps extends HomePageProps {
  /** Whether the last word of the title takes the color of the mark, as only the brand page does. */
  readonly accent?: boolean | undefined;
  /** Whether the page is running text that opens with a tag drawn as an `aside`, which then stands beside the text. */
  readonly aside?: boolean | undefined;
}

/** A title written as a sentence, its last word in the color of the mark. */
function AccentTitle({ title }: { readonly title: string }): JSX.Element {
  const start = title.lastIndexOf(" ") + 1;

  return (
    <>
      {title.slice(0, start)}
      <span className="text-(--mark-lead)">{title.slice(start)}.</span>
    </>
  );
}

/**
 * A page of its own outside the docs frame, such as the hub's brand page: its title and description, then its
 * `Section`s stacked in a 1120px column, or with `aside` its text, with the aside at its inline end.
 *
 * @since 0.0.1
 */
export function StandalonePage({ accent = false, aside = false, page }: StandalonePageProps): JSX.Element {
  const { config } = useSite();
  const content = <PageContent components={homeComponents} layout="page" page={page} />;

  return (
    <PageBoundary slug={page.slug}>
      <PageMain>
        <Note className="max-w-[1120px]" page={page} />
        <PageBody page={page}>
          <article
            className={cn(
              "mx-auto flex w-full max-w-[1120px] flex-col px-6 pt-16 pb-24 max-md:px-4",
              aside ? "@container gap-6 max-md:gap-12" : "gap-16",
            )}
            data-pagefind-body=""
            data-pagefind-meta={`site:${config.id}`}
          >
            <header className="flex flex-col gap-4">
              <h1 className="text-4xl font-semibold tracking-tight text-balance max-md:text-3xl">
                {accent ? <AccentTitle title={page.title} /> : page.title}
              </h1>
              <p className={cn("text-lg text-pretty text-muted-foreground", aside ? "max-w-[640px]" : "max-w-[600px]")}>
                {page.description}
              </p>
            </header>
            {aside ? <div className="docs-prose docs-prose-aside">{content}</div> : content}
          </article>
        </PageBody>
      </PageMain>
    </PageBoundary>
  );
}

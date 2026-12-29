import type { ManifestPage } from "@internal/docs-content/manifest";
import type { JSX, ReactNode } from "react";

import { DocsContext } from "#data/docs-context";
import { ENGLISH_DOCS } from "#data/page-loader";
import { MessagesContext, useEnglishLang } from "#messages/context";
import { en } from "#messages/en";

/**
 * Content that is English on a page in any language, such as a page built from the package's data: what the shell says
 * and lists in it is English too, so one `lang` marks the whole of it.
 *
 * @since 0.0.4
 */
export function EnglishContent({ children }: { readonly children: ReactNode }): JSX.Element {
  const lang = useEnglishLang();

  return lang === undefined ? (
    <>{children}</>
  ) : (
    <MessagesContext value={en}>
      <DocsContext value={ENGLISH_DOCS}>
        <div className="contents" lang={lang}>
          {children}
        </div>
      </DocsContext>
    </MessagesContext>
  );
}

/**
 * Props for {@link PageBody}.
 *
 * @since 0.0.4
 */
export interface PageBodyProps {
  readonly children: ReactNode;
  readonly page: Pick<ManifestPage, "lang">;
}

/**
 * The body of an authored page, in the language the page is written in: {@link EnglishContent} when it has no
 * translation yet.
 *
 * @since 0.0.4
 */
export function PageBody({ children, page }: PageBodyProps): JSX.Element {
  return page.lang === undefined ? <>{children}</> : <EnglishContent>{children}</EnglishContent>;
}

import { Button } from "@codefast/ui/button";
import type { TagProps } from "@internal/docs-content/vocabulary";
import type { JSX, ReactNode } from "react";

import { ExternalLinkLabel } from "#components/external-link-label";
import { useMessages } from "#messages/context";

/**
 * Props for {@link Promo}.
 *
 * @since 0.0.1
 */
export interface PromoProps extends TagProps<"Promo"> {
  readonly children?: ReactNode;
}

/**
 * A card for something of Codefast Labs' that lives on its own site: what it is, a link there, and, when the page gives
 * one, a sample of what it types beside the result.
 *
 * @since 0.0.1
 */
export function Promo({ children, eyebrow, href, label, lang, result, sample, title }: PromoProps): JSX.Element {
  const { promo } = useMessages();
  const id = "promo-title";

  return (
    <aside aria-labelledby={id} className="border-t border-border pt-16 pb-24 max-md:pt-10">
      <div className="flex flex-wrap items-center gap-12 rounded-xl bg-muted p-8">
        <div className="flex min-w-0 flex-[1_1_440px] flex-col gap-3">
          <span className="text-xs font-medium text-muted-foreground">{eyebrow}</span>
          <h2 className="text-2xl font-semibold tracking-tight" id={id} lang={lang}>
            {title}
          </h2>
          <div className="flex flex-col gap-3 text-sm text-muted-foreground [&>p:first-child]:text-base">
            {children}
          </div>
          <Button asChild className="hit-area self-start" size="lg" variant="outline">
            <a href={href}>
              {label}
              <ExternalLinkLabel />
            </a>
          </Button>
        </div>
        {sample === undefined || result === undefined ? null : (
          <figure className="m-0 flex min-w-0 flex-[1_1_440px] flex-col gap-2 rounded-xl bg-card p-6 text-card-foreground shadow-xs ring-1 ring-foreground/10">
            <figcaption className="text-xs font-medium text-muted-foreground">{promo.type}</figcaption>
            <div className="font-mono text-lg text-muted-foreground">{sample}</div>
            <hr className="my-0 border-border" />
            <div className="text-xs font-medium text-muted-foreground">
              {promo.writes(<span lang={lang}>{title}</span>)}
            </div>
            <div className="text-2xl font-semibold tracking-tight" lang={lang}>
              {result}
            </div>
          </figure>
        )}
      </div>
    </aside>
  );
}

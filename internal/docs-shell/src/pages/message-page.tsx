import { Button } from "@codefast/ui/button";
import type { ComponentProps, JSX, ReactNode } from "react";

import { PageMain } from "#frame/page-main";
import { useMessages } from "#messages/context";
import { SiteLink } from "#parts/site-link";
import { useSite } from "#site/site-context";

/**
 * The button to where the site starts: the hub's home page, or a package's overview.
 *
 * @since 0.0.4
 */
export function StartButton(props: Pick<ComponentProps<typeof Button>, "variant">): JSX.Element {
  const { config } = useSite();
  const { page } = useMessages();

  return (
    <Button asChild className="hit-area" {...props}>
      <SiteLink to="/">{config.id === "hub" ? page.goHome : page.goOverview}</SiteLink>
    </Button>
  );
}

/**
 * Props for {@link MessagePage}.
 *
 * @since 0.0.4
 */
export interface MessagePageProps {
  /** The buttons that lead on, the first one leading. */
  readonly actions: ReactNode;
  /** What stands under the buttons. */
  readonly children?: ReactNode;
  readonly lead: string;
  /** A line over the title. */
  readonly mark?: ReactNode;
  readonly title: string;
}

/**
 * A page that stands in for the one asked for, centred: what happened, and the ways on.
 *
 * @since 0.0.4
 */
export function MessagePage({ actions, children, lead, mark, title }: MessagePageProps): JSX.Element {
  return (
    <PageMain>
      <div className="mx-auto flex w-full max-w-[560px] flex-col items-center gap-4 px-4 pt-16 pb-12 text-center md:px-6 md:pt-28">
        {mark}
        <h1 className="text-3xl font-semibold tracking-tight text-balance md:text-4xl">{title}</h1>
        <p className="text-lg text-pretty text-muted-foreground">{lead}</p>
        <div className="mt-2 flex flex-wrap justify-center gap-2">{actions}</div>
        {children}
      </div>
    </PageMain>
  );
}

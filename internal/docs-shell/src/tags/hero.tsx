import { Button } from "@codefast/ui/button";
import { cn } from "@codefast/ui/lib/utils";
import type { TagProps } from "@internal/docs-content/vocabulary";
import type { JSX, ReactElement, ReactNode } from "react";
import { Children, isValidElement } from "react";

import { ExternalLinkLabel } from "#components/external-link-label";
import { SiteLink } from "#components/site-link";
import { HeroContext, INSTALL_ID, usePageLayout } from "#home-context";
import { ComponentPreview } from "#tags/component-preview";
import { ComponentSource } from "#tags/component-source";
import { Example } from "#tags/example";
import { withInlineCode } from "#tags/feature";
import { InstallCommand } from "#tags/install-command";
import { LatestRelease } from "#tags/releases";
import { Specimen } from "#tags/specimen";

/**
 * Props for {@link Action}.
 *
 * @since 0.0.1
 */
export type ActionProps = TagProps<"Action">;

/**
 * A large button link: a page on this site, a fragment of this page, or another site with the external arrow.
 *
 * @since 0.0.1
 */
export function Action({ href, label, variant = "outline" }: ActionProps): JSX.Element {
  const className = "hit-area";
  const buttonVariant = variant === "primary" ? "default" : "outline";

  if (href.startsWith("/")) {
    return (
      <Button asChild className={className} size="lg" variant={buttonVariant}>
        <SiteLink to={href}>{label}</SiteLink>
      </Button>
    );
  }

  return (
    <Button asChild className={className} size="lg" variant={buttonVariant}>
      <a href={href}>
        {label}
        {href.startsWith("#") ? null : <ExternalLinkLabel />}
      </a>
    </Button>
  );
}

const CODE_TAGS: ReadonlyArray<unknown> = [Example, ComponentPreview, ComponentSource, Specimen];

function isElementOf(child: unknown, types: ReadonlyArray<unknown>): child is ReactElement {
  return isValidElement(child) && types.includes(child.type);
}

/**
 * A home's opening: the page's title and description, the `Action`s under them, and whatever else the page puts there
 * (an install command, a note). A code tag (`Example`, `ComponentPreview`, `ComponentSource`, `Specimen`) moves beside
 * them, which splits the hero in two columns from 928px; a `LatestRelease` sits above the title. An `InstallCommand` can
 * be linked, by {@link INSTALL_ID}.
 *
 * @since 0.0.1
 */
export function Hero({ children }: { readonly children?: ReactNode }): JSX.Element {
  const { page } = usePageLayout("Hero");
  const items = Children.toArray(children);
  const code = items.find((child) => isElementOf(child, CODE_TAGS));
  const eyebrow = items.find((child) => isElementOf(child, [LatestRelease]));
  const actions = items.filter((child) => isElementOf(child, [Action]));
  const rest = items.filter((child) => child !== code && child !== eyebrow && !isElementOf(child, [Action]));
  const split = code !== undefined;

  const text = (
    <div className={cn("flex min-w-0 flex-col gap-6", split ? "flex-[1_1_440px] pt-4" : "max-w-[800px]")}>
      {eyebrow}
      <h1 className="text-5xl leading-none font-semibold tracking-tight text-balance max-md:text-4xl max-md:leading-10">
        {page.title}
      </h1>
      <p className={cn("text-lg text-pretty text-muted-foreground", split ? "max-w-[540px]" : "max-w-[640px]")}>
        {withInlineCode(page.lead ?? page.description)}
      </p>
      {actions.length === 0 ? null : <div className="flex flex-wrap gap-2">{actions}</div>}
      <div
        className="flex scroll-mt-[calc(var(--header-height)+1.5rem)] flex-col gap-6 empty:hidden *:data-[slot=install-command]:max-w-[480px] [&>p]:text-xs [&>p]:text-muted-foreground"
        id={rest.some((child) => isElementOf(child, [InstallCommand])) ? INSTALL_ID : undefined}
      >
        {rest}
      </div>
    </div>
  );

  if (!split) {
    return <section className="pt-24 pb-20">{text}</section>;
  }

  return (
    <section className="flex flex-wrap items-start gap-12 pt-[72px] pb-14">
      {text}
      <div className="flex min-w-0 flex-[1_1_440px] flex-col gap-2">
        <HeroContext value>{code}</HeroContext>
      </div>
    </section>
  );
}

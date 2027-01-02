import { Button } from "@codefast/ui/button";
import { cn } from "@codefast/ui/lib/utils";
import type { TagProps } from "@internal/docs-content/vocabulary";
import type { JSX, ReactElement, ReactNode } from "react";
import { Children, isValidElement, useState } from "react";

import { useMessages } from "#messages/context";
import { BareCodeContext, CodeBlockHeaderContext } from "#parts/code/code-block";
import { CodeTabs } from "#parts/code/code-tabs";
import { ExternalLinkLabel } from "#parts/external-link-label";
import { SiteLink } from "#parts/site-link";
import { ComponentPreview } from "#tags/component-preview";
import type { ComponentSourceProps } from "#tags/component-source";
import { ComponentSource, sourceLabel } from "#tags/component-source";
import { Example } from "#tags/example";
import { withInlineCode } from "#tags/feature";
import { HeroContext, INSTALL_ID, usePageLayout } from "#tags/home-context";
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

function isSource(child: unknown): child is ReactElement<ComponentSourceProps> {
  return isElementOf(child, [ComponentSource]);
}

/** One program written in several ways: a tab for each `ComponentSource`, in one panel that keeps its height. */
function HeroPrograms({
  sources,
}: {
  readonly sources: ReadonlyArray<ReactElement<ComponentSourceProps>>;
}): JSX.Element {
  const { code, hero } = useMessages();
  const [shown, setShown] = useState("0");

  return (
    <CodeTabs
      aria-label={hero.programs}
      data-slot="hero-programs"
      steady
      tabs={sources.map(({ props }, index) => {
        const label = sourceLabel(props);

        return {
          content: (
            <CodeBlockHeaderContext value={{ name: label }}>
              <BareCodeContext value>{props.children}</BareCodeContext>
            </CodeBlockHeaderContext>
          ),
          copyLabel: code.copy,
          label,
          text: props.code,
          value: String(index),
        };
      })}
      value={shown}
      onValueChange={setShown}
    />
  );
}

/**
 * A home's opening: the page's title and description, the `Action`s under them, and whatever else the page puts there
 * (an install command, a note). A code tag (`Example`, `ComponentPreview`, `ComponentSource`, `Specimen`) moves beside
 * them, which splits the hero in two columns from 928px, and several `ComponentSource`s share that place, a tab each,
 * named by their `title`; a `LatestRelease` sits above the title. An `InstallCommand` can
 * be linked, by {@link INSTALL_ID}.
 *
 * @since 0.0.1
 */
export function Hero({ children }: { readonly children?: ReactNode }): JSX.Element {
  const { page } = usePageLayout();
  const items = Children.toArray(children);
  const sources = items.filter(isSource);
  const codes = sources.length > 1 ? sources : items.filter((child) => isElementOf(child, CODE_TAGS)).slice(0, 1);
  const eyebrow = items.find((child) => isElementOf(child, [LatestRelease]));
  const actions = items.filter((child) => isElementOf(child, [Action]));
  const rest = items.filter(
    (child) => !codes.some((code) => code === child) && child !== eyebrow && !isElementOf(child, [Action]),
  );
  const split = codes.length > 0;

  const text = (
    <div className={cn("flex min-w-0 flex-col gap-6", split ? "flex-[1_1_440px] pt-4" : "max-w-[800px]")}>
      {eyebrow}
      <h1 className="text-5xl font-semibold tracking-tight text-balance max-md:text-4xl">{page.title}</h1>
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
        <HeroContext value>{sources.length > 1 ? <HeroPrograms sources={sources} /> : codes}</HeroContext>
      </div>
    </section>
  );
}

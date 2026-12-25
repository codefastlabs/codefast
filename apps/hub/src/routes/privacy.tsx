import { ExternalLinkLabel } from "@internal/docs-shell/components/external-link-label";
import { PageMain } from "@internal/docs-shell/components/page-main";
import { ScrollRegion } from "@internal/docs-shell/components/scroll-region";
import { pageHead } from "@internal/docs-shell/head";
import { loadPageAt } from "@internal/docs-shell/page-route";
import { CONSENT_MAX_AGE_DAYS, SHARED_COOKIE_DOMAIN } from "@internal/docs-shell/preferences";
import { EXAMPLE_ITEMS, OPT_IN_REGIONS, STORED_ITEMS } from "@internal/docs-shell/privacy-facts";
import { createFileRoute } from "@tanstack/react-router";
import type { JSX, ReactNode } from "react";

import { PrivacyChoices } from "#privacy-choices";
import { siteConfig } from "#site";

const H2_CLASS = "text-xl font-semibold";
const PROSE_CLASS = "text-base leading-7";
const LINK_CLASS = "font-medium text-primary underline decoration-1 underline-offset-4 hover:decoration-2";
const INLINE_CODE_CLASS = "rounded bg-muted px-1 py-0.5 font-mono text-[0.875em] whitespace-nowrap";

/*
 * Below md the storage table becomes one card per row: the name titles it, the other cells read label: value.
 */
const CELL_CLASS =
  "border-t border-border p-2 align-top max-md:block max-md:flow-root max-md:border-t-0 max-md:py-0.5 max-md:ps-[131px] max-md:pe-0 max-md:before:float-start max-md:before:-ms-[131px] max-md:before:w-[119px] max-md:before:pt-0.5 max-md:before:text-xs max-md:before:text-muted-foreground max-md:before:content-[attr(data-label)]";
const NAME_CELL_CLASS =
  "border-t border-border p-2 align-top max-md:block max-md:border-t-0 max-md:p-0 max-md:pb-1 max-md:font-medium";
const COUNT_WORDS = ["no", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine"] as const;

function countWord(count: number): string {
  return COUNT_WORDS[count] ?? String(count);
}

function capitalize(text: string): string {
  return text.charAt(0).toUpperCase() + text.slice(1);
}

const HEAD_CELL_CLASS = "h-10 border-b border-border px-2 text-start font-medium whitespace-nowrap";

function Measured({ children, label }: { readonly children: ReactNode; readonly label: string }): JSX.Element {
  return (
    <div className="flex flex-col gap-1 p-4 not-first:border-t not-first:border-border">
      <span className="text-sm font-medium">{label}</span>
      <span className="text-sm text-muted-foreground">{children}</span>
    </div>
  );
}

function RegionPanel({
  caption,
  children,
  label,
}: {
  readonly caption: string;
  readonly children: ReactNode;
  readonly label: string;
}): JSX.Element {
  return (
    <div className="flex flex-col gap-1 rounded-xl bg-muted p-4">
      <span className="text-xs font-medium text-muted-foreground">{caption}</span>
      <span className="text-sm font-medium">{label}</span>
      <span className="text-sm text-muted-foreground">{children}</span>
    </div>
  );
}

function StorageTable(): JSX.Element {
  return (
    <ScrollRegion
      aria-labelledby="cookies-title"
      as="section"
      className="[scrollbar-width:thin] overflow-x-auto rounded-lg border border-border"
    >
      <table className="w-full border-collapse text-sm">
        <caption className="sr-only">What the {SHARED_COOKIE_DOMAIN} sites store in your browser</caption>
        <thead className="max-md:hidden">
          <tr>
            <th className={HEAD_CELL_CLASS} scope="col">
              Name
            </th>
            <th className={HEAD_CELL_CLASS} scope="col">
              Where
            </th>
            <th className={HEAD_CELL_CLASS} scope="col">
              Lasts
            </th>
            <th className={HEAD_CELL_CLASS} scope="col">
              Purpose
            </th>
          </tr>
        </thead>
        <tbody className="[&>tr:first-child>td]:border-t-0">
          {[...STORED_ITEMS, ...EXAMPLE_ITEMS].map((item) => (
            <tr
              className="hover:bg-muted/50 max-md:block max-md:border-t max-md:border-border max-md:px-3 max-md:py-2.5 max-md:first:border-t-0"
              key={item.name}
            >
              <td className={NAME_CELL_CLASS} data-label="Name">
                <code className="font-mono text-[0.875em] whitespace-nowrap max-md:[overflow-wrap:anywhere] max-md:whitespace-normal">
                  {item.name}
                </code>
              </td>
              <td className={CELL_CLASS} data-label="Where">
                {item.where}
              </td>
              <td className={CELL_CLASS} data-label="Lasts">
                {item.lasts}
              </td>
              <td className={CELL_CLASS} data-label="Purpose">
                {item.purpose}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </ScrollRegion>
  );
}

function Privacy(): JSX.Element {
  const { page } = Route.useLoaderData();
  const cookies = STORED_ITEMS.filter((item) => item.where === "Cookie").length;
  const keys = STORED_ITEMS.length - cookies;

  return (
    <PageMain>
      <div
        className="mx-auto flex w-full max-w-[1120px] flex-wrap items-start gap-12 px-6 pt-16 pb-24 max-md:px-4"
        data-pagefind-body=""
        data-pagefind-meta={`site:${siteConfig.id}`}
      >
        <header className="flex basis-full flex-col gap-4 md:-mb-6">
          <h1 className="text-4xl font-semibold tracking-tight text-balance">{page.title}</h1>
          <p className="max-w-[640px] text-lg text-pretty text-muted-foreground">{page.description}</p>
        </header>
        {/* The control a visitor came for comes first in the DOM, so focus order matches a phone's reading order; from
            md it sits beside the article, at its inline end. */}
        <PrivacyChoices />
        <article className="flex min-w-0 flex-[999_1_560px] flex-col gap-4">
          <h2 className={H2_CLASS} id="measured">
            What is measured
          </h2>
          <div className="overflow-hidden rounded-xl bg-card text-card-foreground shadow-xs ring-1 ring-foreground/10">
            <Measured label="Google Analytics 4">
              The pages you view. While analytics is allowed it sets its own cookies, listed below. Its script loads
              only when analytics is allowed: after you accept where your region asks first, and from the first page
              elsewhere.
            </Measured>
            <Measured label="Vercel Analytics">
              The same page views, counted without cookies; these sites give it no identifier. Like Google Analytics, it
              waits for your choice wherever your region asks for one first, as below.
            </Measured>
          </div>
          <p className={PROSE_CLASS}>The sites ask only for analytics. Nothing here measures ads.</p>

          <h2 className={`${H2_CLASS} mt-6`}>Your region sets the default</h2>
          <div className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,320px),1fr))] gap-4">
            <RegionPanel caption="Opt-in" label={capitalize(OPT_IN_REGIONS)}>
              Nothing is measured until you allow it.
            </RegionPanel>
            <RegionPanel caption="Opt-out" label="US and elsewhere">
              Measured until you decline.
            </RegionPanel>
          </div>
          <p className={PROSE_CLASS}>
            Your region comes from the country your request arrives from. When a site cannot tell where you are, it
            treats you as opt-in: nothing is measured until you allow it.
          </p>
          <p className={PROSE_CLASS}>
            A browser that sends{" "}
            <a className={LINK_CLASS} href="https://globalprivacycontrol.org">
              Global Privacy Control
              <ExternalLinkLabel />
            </a>{" "}
            turns off ad measurement, wherever you are. These sites do no ad measurement, so it changes nothing here;
            your analytics choice is still yours to make.
          </p>

          <h2 className={`${H2_CLASS} mt-6`}>One choice for every site</h2>
          <p className={PROSE_CLASS}>
            Your choice is saved once for {SHARED_COOKIE_DOMAIN} and every site under it, so you answer once whether you
            are reading ui, di or any other package. After {CONSENT_MAX_AGE_DAYS} days you are asked again.
          </p>

          <h2 className={`${H2_CLASS} mt-6`} id="cookies-title">
            What the sites store
          </h2>
          <p className={PROSE_CLASS}>
            {capitalize(countWord(cookies))} cookies on{" "}
            <code className={INLINE_CODE_CLASS}>{SHARED_COOKIE_DOMAIN}</code>, and {countWord(keys)} keys in your
            browser's storage. None needs your consent: each keeps a choice you made, or what the sites need to apply
            it, and none identifies you. The last {countWord(EXAMPLE_ITEMS.length)} rows are set by examples on the ui
            site, and only when you use them.
          </p>
          <StorageTable />
          <p className="text-sm text-muted-foreground">
            Google Analytics adds its own two cookies, <code className={INLINE_CODE_CLASS}>_ga</code> and{" "}
            <code className={INLINE_CODE_CLASS}>{"_ga_<id>"}</code>, only while analytics is allowed; see{" "}
            <a className={LINK_CLASS} href="#measured">
              What is measured
            </a>
            .
          </p>
        </article>
      </div>
    </PageMain>
  );
}

export const Route = createFileRoute("/privacy")({
  component: Privacy,
  head: ({ loaderData }) =>
    loaderData
      ? pageHead({
          description: loaderData.page.description,
          path: "/privacy",
          site: siteConfig.id,
          title: loaderData.page.title,
        })
      : {},
  loader: () => loadPageAt("/privacy"),
});

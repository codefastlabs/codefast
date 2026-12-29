import { Button } from "@codefast/ui/button";
import { ButtonGroup } from "@codefast/ui/button-group";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@codefast/ui/dropdown-menu";
import type { ManifestPage } from "@internal/docs-content/manifest";
import { languagePath, markdownPath } from "@internal/docs-content/paths";
import { CheckIcon, ChevronDownIcon, CopyIcon, XIcon } from "lucide-react";
import type { JSX } from "react";

import { useOverlay } from "#lib/overlay";
import { useMessages } from "#messages/context";
import { useCopy } from "#parts/code/use-copy";
import { ExternalLinkNote } from "#parts/external-link-label";
import { siteOrigin } from "#site/site-config";
import { useSite } from "#site/site-context";

/** Downloads a page's Markdown, as the plain text a clipboard takes. */
async function downloadMarkdown(href: string): Promise<Blob> {
  const response = await fetch(href);

  if (!response.ok) {
    throw new Error(`${href} answered ${String(response.status)}`);
  }

  return new Blob([await response.text()], { type: "text/plain" });
}

/**
 * Copies a page's Markdown. A browser refuses a copy that starts too long after the press, so the copy starts first and
 * waits for the download itself.
 */
async function copyMarkdown(href: string): Promise<void> {
  await navigator.clipboard.write([new ClipboardItem({ "text/plain": downloadMarkdown(href) })]);
}

/** The links that open an assistant with `prompt` as the first message. */
function assistantUrls(prompt: string): { readonly chatgpt: string; readonly claude: string } {
  const query = encodeURIComponent(prompt);

  return {
    chatgpt: `https://chatgpt.com/?hints=search&q=${query}`,
    claude: `https://claude.ai/new?q=${query}`,
  };
}

const HINT_CLASS = "ms-auto font-mono text-xs text-muted-foreground";

/**
 * Props for {@link PageActions}.
 *
 * @since 0.0.4
 */
export interface PageActionsProps {
  readonly page: Pick<ManifestPage, "lang" | "slug">;
}

/**
 * A split button: copy the page as Markdown, and a menu with its `.md` twin, two assistants and the site's `llms.txt`.
 * The Markdown is in the language the page is written in, as the reader sees it.
 *
 * @since 0.0.1
 */
export function PageActions({ page }: PageActionsProps): JSX.Element {
  const { config } = useSite();
  const { actions, language } = useMessages();
  const { copy, state } = useCopy();
  const overlay = useOverlay("page-actions");
  const markdownHref = markdownPath(page.slug, page.lang ?? language);
  const assistants = assistantUrls(actions.prompt(`${siteOrigin(config.id)}${markdownHref}`));

  return (
    <div className="flex items-center">
      <ButtonGroup>
        <Button
          className="hit-area"
          size="sm"
          variant="outline"
          onClick={() => {
            copy(() => copyMarkdown(markdownHref));
          }}
        >
          {state === "copied" ? (
            <CheckIcon aria-hidden />
          ) : state === "failed" ? (
            <XIcon aria-hidden />
          ) : (
            <CopyIcon aria-hidden />
          )}
          {state === "copied" ? actions.copied : state === "failed" ? actions.failed : actions.copy}
        </Button>
        <DropdownMenu {...overlay}>
          <DropdownMenuTrigger asChild>
            <Button aria-label={actions.more} className="hit-area" size="icon-sm" variant="outline">
              <ChevronDownIcon aria-hidden />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="start" className="w-60">
            <DropdownMenuItem asChild>
              <a href={markdownHref}>
                {actions.markdown}
                <span className={HINT_CLASS}>.md</span>
              </a>
            </DropdownMenuItem>
            <DropdownMenuItem asChild>
              <a href={assistants.chatgpt}>
                {actions.chatgpt}
                <ExternalLinkNote />
              </a>
            </DropdownMenuItem>
            <DropdownMenuItem asChild>
              <a href={assistants.claude}>
                {actions.claude}
                <ExternalLinkNote />
              </a>
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem asChild>
              <a href={languagePath(language, "/llms.txt")}>
                {actions.llms}
                <span className={HINT_CLASS}>llms.txt</span>
              </a>
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </ButtonGroup>
      <output aria-live="polite" className="sr-only">
        {state === "copied" ? actions.copiedStatus : state === "failed" ? actions.failedStatus : ""}
      </output>
    </div>
  );
}

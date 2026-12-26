import { Button } from "@codefast/ui/button";
import { ButtonGroup } from "@codefast/ui/button-group";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@codefast/ui/dropdown-menu";
import { markdownPath } from "@internal/docs-content/paths";
import { CheckIcon, ChevronDownIcon, CopyIcon } from "lucide-react";
import type { JSX } from "react";
import { useEffect, useState } from "react";

import { siteOrigin } from "#site-config";
import { useSite } from "#site-context";

type CopyStatus = "copied" | "failed" | "idle";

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

/**
 * The links an assistant opens with this page's Markdown twin as its first message.
 *
 * @since 0.0.1
 */
export function assistantUrls(markdownUrl: string): { readonly chatgpt: string; readonly claude: string } {
  const prompt = encodeURIComponent(`Read ${markdownUrl} so I can ask questions about it.`);

  return {
    chatgpt: `https://chatgpt.com/?hints=search&q=${prompt}`,
    claude: `https://claude.ai/new?q=${prompt}`,
  };
}

const HINT_CLASS = "ms-auto font-mono text-xs text-muted-foreground";

/**
 * A split button: copy the page as Markdown, and a menu with its `.md` twin, two assistants and the site's `llms.txt`.
 *
 * @since 0.0.1
 */
export function PageActions({ slug }: { readonly slug: string }): JSX.Element {
  const { config } = useSite();
  const [status, setStatus] = useState<CopyStatus>("idle");
  const markdownHref = markdownPath(slug);
  const assistants = assistantUrls(`${siteOrigin(config.id)}${markdownHref}`);

  useEffect(() => {
    if (status === "idle") {
      return;
    }

    const timer = setTimeout(() => {
      setStatus("idle");
    }, 2000);

    return () => {
      clearTimeout(timer);
    };
  }, [status]);

  return (
    <div className="flex items-center">
      <ButtonGroup>
        <Button
          className="hit-area"
          size="sm"
          variant="outline"
          onClick={() => {
            copyMarkdown(markdownHref).then(
              () => {
                setStatus("copied");
              },
              () => {
                setStatus("failed");
              },
            );
          }}
        >
          {status === "copied" ? <CheckIcon aria-hidden /> : <CopyIcon aria-hidden />}
          {status === "copied" ? "Copied" : status === "failed" ? "Copy failed" : "Copy page"}
        </Button>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button aria-label="More page actions" className="hit-area" size="icon-sm" variant="outline">
              <ChevronDownIcon aria-hidden />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="start" className="w-60">
            <DropdownMenuItem asChild>
              <a href={markdownHref}>
                View as Markdown
                <span className={HINT_CLASS}>.md</span>
              </a>
            </DropdownMenuItem>
            <DropdownMenuItem asChild>
              <a href={assistants.chatgpt}>
                Open in ChatGPT
                <span className="sr-only">(opens another site)</span>
              </a>
            </DropdownMenuItem>
            <DropdownMenuItem asChild>
              <a href={assistants.claude}>
                Open in Claude
                <span className="sr-only">(opens another site)</span>
              </a>
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem asChild>
              <a href="/llms.txt">
                This site for AI tools
                <span className={HINT_CLASS}>llms.txt</span>
              </a>
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </ButtonGroup>
      <output aria-live="polite" className="sr-only">
        {status === "copied" ? "Page copied as Markdown" : status === "failed" ? "Copying the page failed" : ""}
      </output>
    </div>
  );
}

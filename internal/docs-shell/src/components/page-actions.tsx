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

async function pageMarkdown(slug: string): Promise<string> {
  const { markdown } = await import("virtual:docs-content/markdown");
  const text = markdown[slug];

  if (text === undefined) {
    throw new Error(`No Markdown for "${slug}"`);
  }

  return text;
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
          className="max-md:min-h-11"
          size="sm"
          variant="outline"
          onClick={() => {
            pageMarkdown(slug)
              .then((text) => navigator.clipboard.writeText(text))
              .then(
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
            <Button aria-label="More page actions" className="max-md:size-11" size="icon-sm" variant="outline">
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

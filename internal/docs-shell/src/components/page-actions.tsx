import { Button } from "@codefast/ui/button";
import { ButtonGroup } from "@codefast/ui/button-group";
import { markdownPath } from "@internal/docs-content/paths";
import { CheckIcon, CopyIcon, FileTextIcon } from "lucide-react";
import type { JSX } from "react";
import { useEffect, useState } from "react";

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
 * Copy the page as Markdown, or open the `.md` file, for pasting into an assistant.
 */
export function PageActions({ slug }: { readonly slug: string }): JSX.Element {
  const [status, setStatus] = useState<CopyStatus>("idle");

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
    <div className="flex items-center gap-2">
      <ButtonGroup>
        <Button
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
        <Button asChild size="sm" variant="outline">
          <a href={markdownPath(slug)}>
            <FileTextIcon aria-hidden />
            View as Markdown
          </a>
        </Button>
      </ButtonGroup>
      <output aria-live="polite" className="sr-only">
        {status === "copied" ? "Page copied as Markdown" : status === "failed" ? "Copying the page failed" : ""}
      </output>
    </div>
  );
}

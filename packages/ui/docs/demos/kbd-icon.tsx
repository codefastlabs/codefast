import { Kbd, KbdGroup } from "@codefast/ui/kbd";
import { ArrowDownIcon, ArrowUpIcon, CommandIcon } from "lucide-react";

export default function KbdIcon() {
  return (
    <div className="flex flex-col items-center gap-3 text-sm text-muted-foreground">
      <p>
        Use{" "}
        <KbdGroup>
          <Kbd>
            <ArrowUpIcon aria-hidden="true" />
            <span className="sr-only">Up arrow</span>
          </Kbd>
          <Kbd>
            <ArrowDownIcon aria-hidden="true" />
            <span className="sr-only">Down arrow</span>
          </Kbd>
        </KbdGroup>{" "}
        to move through the results.
      </p>
      <p>
        <KbdGroup>
          <Kbd>
            <CommandIcon aria-hidden="true" />
            <span className="sr-only">Command</span>
          </Kbd>
          <Kbd>P</Kbd>
        </KbdGroup>{" "}
        opens the command palette on a Mac.
      </p>
    </div>
  );
}

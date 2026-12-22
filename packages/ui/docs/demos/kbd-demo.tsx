import { Kbd, KbdGroup } from "@codefast/ui/kbd";

export default function KbdDemo() {
  return (
    <div className="flex flex-col items-center gap-3 text-sm text-muted-foreground">
      <p>
        Press{" "}
        <KbdGroup>
          <Kbd>Ctrl</Kbd>
          <Kbd>K</Kbd>
        </KbdGroup>{" "}
        to search.
      </p>
      <p>
        Press{" "}
        <KbdGroup>
          <Kbd>Shift</Kbd>
          <Kbd>Enter</Kbd>
        </KbdGroup>{" "}
        for a new line.
      </p>
    </div>
  );
}

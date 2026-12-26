import { Bubble, BubbleContent } from "@codefast/ui/bubble";

export default function BubbleAnswer() {
  return (
    <Bubble className="w-80" variant="ghost">
      <BubbleContent className="flex flex-col gap-3">
        <p>The install fails because two people changed the same package on the same day. Check three things:</p>
        <ul className="flex list-disc flex-col gap-1 ps-5">
          <li>Your branch has the latest changes from the main one.</li>
          <li>
            You ran <code className="rounded-sm bg-muted px-1 py-0.5 font-mono text-[0.875em]">pnpm install</code> after
            that.
          </li>
          <li>The lockfile is in your commit.</li>
        </ul>
        <p>If it still fails, send me the first lines of the error.</p>
      </BubbleContent>
    </Bubble>
  );
}

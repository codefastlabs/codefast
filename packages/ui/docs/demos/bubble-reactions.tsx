import { Bubble, BubbleContent, BubbleReactions } from "@codefast/ui/bubble";

export default function BubbleReactionsDemo() {
  return (
    <div className="flex w-72 flex-col gap-10 py-4">
      <Bubble variant="muted">
        <BubbleContent>The staging deploy is green.</BubbleContent>
        <BubbleReactions>
          <span aria-hidden="true">🎉</span>
          <span aria-hidden="true">🚀</span>
          <span className="sr-only">Reactions: party popper, rocket</span>
        </BubbleReactions>
      </Bubble>
      <Bubble align="end">
        <BubbleContent>Great, promoting it to production now.</BubbleContent>
        <BubbleReactions align="start" side="top">
          <span aria-hidden="true">👀</span>
          <span aria-hidden="true">+2</span>
          <span className="sr-only">Reactions: eyes, and 2 more</span>
        </BubbleReactions>
      </Bubble>
    </div>
  );
}

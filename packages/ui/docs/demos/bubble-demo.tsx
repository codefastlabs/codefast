// #region usage
import { Bubble, BubbleContent, BubbleGroup, BubbleReactions } from "@codefast/ui/bubble";
// #endregion

export default function BubbleDemo() {
  return (
    // #region usage
    <div className="flex w-72 flex-col gap-3 pb-4">
      <Bubble align="end">
        <BubbleContent>Is the release still on for Friday?</BubbleContent>
      </Bubble>
      <BubbleGroup>
        <Bubble variant="muted">
          <BubbleContent>Yes, the last fix merged this morning.</BubbleContent>
        </Bubble>
        <Bubble variant="muted">
          <BubbleContent>I will tag it after the checks pass.</BubbleContent>
          <BubbleReactions>
            <span aria-hidden="true">👍</span>
            <span className="sr-only">Reaction: thumbs up</span>
          </BubbleReactions>
        </Bubble>
      </BubbleGroup>
    </div>
    // #endregion
  );
}

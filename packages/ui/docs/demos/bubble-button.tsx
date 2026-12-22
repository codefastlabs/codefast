import { Bubble, BubbleContent } from "@codefast/ui/bubble";

export default function BubbleButton() {
  return (
    <div className="flex w-72 flex-col gap-2">
      <Bubble variant="outline">
        <BubbleContent asChild>
          <button type="button">Show the full error log</button>
        </BubbleContent>
      </Bubble>
      <Bubble align="end" variant="secondary">
        <BubbleContent asChild>
          <a href="#build-412">Build #412</a>
        </BubbleContent>
      </Bubble>
    </div>
  );
}

import { Bubble, BubbleContent } from "@codefast/ui/bubble";

const VARIANTS = ["default", "secondary", "muted", "tinted", "outline", "ghost", "destructive"] as const;

export default function BubbleVariants() {
  return (
    <div className="flex w-72 flex-col gap-2">
      {VARIANTS.map((variant) => (
        <Bubble key={variant} variant={variant}>
          <BubbleContent>variant=&quot;{variant}&quot;</BubbleContent>
        </Bubble>
      ))}
    </div>
  );
}

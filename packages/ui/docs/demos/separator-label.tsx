import { Separator, SeparatorItem } from "@codefast/ui/separator";

const ALIGNMENTS = ["start", "center", "end"] as const;

export default function SeparatorLabel() {
  return (
    <div className="flex w-72 flex-col gap-8">
      {ALIGNMENTS.map((align) => (
        <Separator align={align} key={align}>
          <SeparatorItem>{align}</SeparatorItem>
        </Separator>
      ))}
    </div>
  );
}

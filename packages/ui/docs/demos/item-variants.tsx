import { Item, ItemContent, ItemDescription, ItemTitle } from "@codefast/ui/item";

const VARIANTS = ["default", "outline", "muted"] as const;

export default function ItemVariants() {
  return (
    <div className="flex w-80 flex-col gap-3">
      {VARIANTS.map((variant) => (
        <Item key={variant} variant={variant}>
          <ItemContent>
            <ItemTitle>variant=&quot;{variant}&quot;</ItemTitle>
            <ItemDescription>Weekly summary, sent every Monday.</ItemDescription>
          </ItemContent>
        </Item>
      ))}
    </div>
  );
}

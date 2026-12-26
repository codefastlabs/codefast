import { Button } from "@codefast/ui/button";
import { Item, ItemContent, ItemDescription, ItemFooter, ItemGroup, ItemHeader, ItemTitle } from "@codefast/ui/item";

const HIKES = [
  { name: "Lake path", price: "$20", text: "Two hours, flat" },
  { name: "Ridge walk", price: "$35", text: "Five hours, steep" },
  { name: "Summit at dawn", price: "$80", text: "Seven hours, guided" },
] as const;

export default function ItemHeaderDemo() {
  return (
    <ItemGroup className="grid w-144 sm:grid-cols-3">
      {HIKES.map(({ name, price, text }) => (
        // oxlint-disable-next-line jsx-a11y/prefer-tag-over-role -- ItemGroup is a div with role="list", where an li is not valid HTML
        <Item key={name} role="listitem" variant="outline">
          <ItemHeader>
            <img alt="" className="h-24 w-full rounded-sm object-cover" src="/mountains.svg" />
          </ItemHeader>
          <ItemContent>
            <ItemTitle>{name}</ItemTitle>
            <ItemDescription>{text}</ItemDescription>
          </ItemContent>
          <ItemFooter>
            <span className="font-medium tabular-nums">{price}</span>
            <Button aria-label={`Book ${name}`} size="sm" variant="outline">
              Book
            </Button>
          </ItemFooter>
        </Item>
      ))}
    </ItemGroup>
  );
}

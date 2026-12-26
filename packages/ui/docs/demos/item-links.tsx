import { Item, ItemActions, ItemContent, ItemDescription, ItemGroup, ItemMedia, ItemTitle } from "@codefast/ui/item";
import { ChevronRightIcon } from "lucide-react";

const HIKES = [
  { href: "#lake-path", text: "Two hours, flat", title: "Lake path" },
  { href: "#ridge-walk", text: "Five hours, steep", title: "Ridge walk" },
  { href: "#summit-at-dawn", text: "Seven hours, with a guide", title: "Summit at dawn" },
] as const;

export default function ItemLinks() {
  return (
    <ItemGroup className="w-80 gap-2">
      {HIKES.map(({ href, text, title }) => (
        // oxlint-disable-next-line jsx-a11y/prefer-tag-over-role -- ItemGroup is a div with role="list", where an li is not valid HTML
        <div key={href} role="listitem">
          <Item asChild variant="outline">
            <a href={href}>
              <ItemMedia variant="image">
                <img alt="" src="/mountains.svg" />
              </ItemMedia>
              <ItemContent>
                <ItemTitle>{title}</ItemTitle>
                <ItemDescription>{text}</ItemDescription>
              </ItemContent>
              <ItemActions>
                <ChevronRightIcon className="size-4 rtl:rotate-180" />
              </ItemActions>
            </a>
          </Item>
        </div>
      ))}
    </ItemGroup>
  );
}

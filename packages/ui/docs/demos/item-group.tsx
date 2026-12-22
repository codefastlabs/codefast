import { Avatar, AvatarFallback } from "@codefast/ui/avatar";
import { Button } from "@codefast/ui/button";
import {
  Item,
  ItemActions,
  ItemContent,
  ItemDescription,
  ItemGroup,
  ItemMedia,
  ItemSeparator,
  ItemTitle,
} from "@codefast/ui/item";
import { Fragment } from "react";

const PEOPLE = [
  { email: "ada@example.com", initials: "AL", name: "Ada Lovelace" },
  { email: "jamal@example.com", initials: "JR", name: "Jamal Reid" },
  { email: "sofia@example.com", initials: "SN", name: "Sofia Novak" },
] as const;

export default function ItemGroupDemo() {
  return (
    <ItemGroup className="w-80 gap-0">
      {PEOPLE.map((person, index) => (
        <Fragment key={person.email}>
          {index > 0 ? <ItemSeparator className="my-0" /> : null}
          {/* oxlint-disable-next-line jsx-a11y/prefer-tag-over-role -- ItemGroup is a div with role="list", where an li is not valid HTML */}
          <Item role="listitem">
            <ItemMedia>
              <Avatar>
                <AvatarFallback>{person.initials}</AvatarFallback>
              </Avatar>
            </ItemMedia>
            <ItemContent className="gap-0.5">
              <ItemTitle>{person.name}</ItemTitle>
              <ItemDescription>{person.email}</ItemDescription>
            </ItemContent>
            <ItemActions>
              <Button aria-label={`Message ${person.name}`} size="sm" variant="ghost">
                Message
              </Button>
            </ItemActions>
          </Item>
        </Fragment>
      ))}
    </ItemGroup>
  );
}

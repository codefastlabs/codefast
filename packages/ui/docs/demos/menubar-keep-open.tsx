import { Menubar, MenubarCheckboxItem, MenubarContent, MenubarMenu, MenubarTrigger } from "@codefast/ui/menubar";
import { useState } from "react";

const OPTIONS = ["Bookmarks bar", "Side panel", "Status bar"];

export default function MenubarKeepOpen() {
  const [shown, setShown] = useState(["Bookmarks bar", "Status bar"]);

  return (
    <Menubar defaultValue="view">
      <MenubarMenu value="view">
        <MenubarTrigger>View</MenubarTrigger>
        <MenubarContent>
          {OPTIONS.map((option) => (
            <MenubarCheckboxItem
              key={option}
              checked={shown.includes(option)}
              onCheckedChange={(checked) => {
                setShown((current) => (checked ? [...current, option] : current.filter((name) => name !== option)));
              }}
              onSelect={(event) => {
                event.preventDefault();
              }}
            >
              {option}
            </MenubarCheckboxItem>
          ))}
        </MenubarContent>
      </MenubarMenu>
    </Menubar>
  );
}

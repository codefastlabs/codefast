import {
  Menubar,
  MenubarContent,
  MenubarGroup,
  MenubarItem,
  MenubarLabel,
  MenubarMenu,
  MenubarRadioGroup,
  MenubarRadioItem,
  MenubarSeparator,
  MenubarTrigger,
} from "@codefast/ui/menubar";
import { useState } from "react";

export default function MenubarRadio() {
  const [profile, setProfile] = useState("work");

  return (
    <Menubar defaultValue="profiles">
      <MenubarMenu value="profiles">
        <MenubarTrigger>Profiles</MenubarTrigger>
        <MenubarContent>
          <MenubarLabel>Signed in as</MenubarLabel>
          <MenubarRadioGroup onValueChange={setProfile} value={profile}>
            <MenubarRadioItem value="personal">Personal</MenubarRadioItem>
            <MenubarRadioItem value="work">Work</MenubarRadioItem>
            <MenubarRadioItem value="school">School</MenubarRadioItem>
          </MenubarRadioGroup>
          <MenubarSeparator />
          <MenubarGroup>
            <MenubarItem inset>Edit profiles</MenubarItem>
            <MenubarItem inset>Add a profile</MenubarItem>
          </MenubarGroup>
        </MenubarContent>
      </MenubarMenu>
    </Menubar>
  );
}

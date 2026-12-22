// #region usage
import { Menubar, MenubarContent, MenubarItem, MenubarMenu, MenubarTrigger } from "@codefast/ui/menubar";
// #endregion

export default function MenubarUsage() {
  return (
    // #region usage
    <Menubar>
      <MenubarMenu>
        <MenubarTrigger>File</MenubarTrigger>
        <MenubarContent>
          <MenubarItem>New tab</MenubarItem>
          <MenubarItem>New window</MenubarItem>
        </MenubarContent>
      </MenubarMenu>
    </Menubar>
    // #endregion
  );
}

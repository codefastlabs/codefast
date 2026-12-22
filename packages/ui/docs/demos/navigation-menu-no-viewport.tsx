import {
  NavigationMenu,
  NavigationMenuContent,
  NavigationMenuItem,
  NavigationMenuLink,
  NavigationMenuList,
  NavigationMenuTrigger,
} from "@codefast/ui/navigation-menu";

export default function NavigationMenuNoViewport() {
  return (
    <NavigationMenu defaultValue="account" viewport={false}>
      <NavigationMenuList>
        <NavigationMenuItem value="account">
          <NavigationMenuTrigger>Account</NavigationMenuTrigger>
          <NavigationMenuContent>
            <ul className="grid w-40 gap-1">
              <li>
                <NavigationMenuLink href="#profile">Profile</NavigationMenuLink>
              </li>
              <li>
                <NavigationMenuLink href="#billing">Billing</NavigationMenuLink>
              </li>
              <li>
                <NavigationMenuLink href="#settings">Settings</NavigationMenuLink>
              </li>
            </ul>
          </NavigationMenuContent>
        </NavigationMenuItem>
        <NavigationMenuItem>
          <NavigationMenuTrigger>Help</NavigationMenuTrigger>
          <NavigationMenuContent>
            <ul className="grid w-40 gap-1">
              <li>
                <NavigationMenuLink href="#docs">Documentation</NavigationMenuLink>
              </li>
              <li>
                <NavigationMenuLink href="#support">Contact support</NavigationMenuLink>
              </li>
            </ul>
          </NavigationMenuContent>
        </NavigationMenuItem>
      </NavigationMenuList>
    </NavigationMenu>
  );
}

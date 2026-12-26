import {
  NavigationMenu,
  NavigationMenuItem,
  NavigationMenuLink,
  NavigationMenuList,
} from "@codefast/ui/navigation-menu";
import { navigationMenuTriggerVariants } from "@codefast/ui/variants/navigation-menu";
import { Link } from "@tanstack/react-router";

const PAGES = [
  { title: "Navigation menu", to: "/components/navigation/navigation-menu" },
  { title: "Menubar", to: "/components/navigation/menubar" },
  { title: "Tabs", to: "/components/navigation/tabs" },
];

export default function NavigationMenuRouter() {
  return (
    <NavigationMenu>
      <NavigationMenuList>
        {PAGES.map((page) => (
          <NavigationMenuItem key={page.to}>
            <NavigationMenuLink asChild className={navigationMenuTriggerVariants()}>
              <Link activeProps={{ "data-active": true }} to={page.to}>
                {page.title}
              </Link>
            </NavigationMenuLink>
          </NavigationMenuItem>
        ))}
      </NavigationMenuList>
    </NavigationMenu>
  );
}

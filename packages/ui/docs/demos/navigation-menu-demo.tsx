// #region usage
import {
  NavigationMenu,
  NavigationMenuContent,
  NavigationMenuItem,
  NavigationMenuLink,
  NavigationMenuList,
  NavigationMenuTrigger,
} from "@codefast/ui/navigation-menu";
import { navigationMenuTriggerVariants } from "@codefast/ui/variants/navigation-menu";

const GUIDES = [
  { description: "Install the package and render a first component.", href: "#installation", title: "Installation" },
  { description: "Pick a palette and switch between light and dark.", href: "#theming", title: "Theming" },
  { description: "Mirror the layout for right-to-left languages.", href: "#rtl", title: "Right to left" },
] as const;
// #endregion

export default function NavigationMenuDemo() {
  return (
    // #region usage
    <NavigationMenu>
      <NavigationMenuList>
        <NavigationMenuItem>
          <NavigationMenuTrigger>Guides</NavigationMenuTrigger>
          <NavigationMenuContent>
            <ul className="grid w-72 gap-1">
              {GUIDES.map((guide) => (
                <li key={guide.href}>
                  <NavigationMenuLink className="flex-col items-start gap-0.5" href={guide.href}>
                    <span className="font-medium">{guide.title}</span>
                    <span className="text-muted-foreground">{guide.description}</span>
                  </NavigationMenuLink>
                </li>
              ))}
            </ul>
          </NavigationMenuContent>
        </NavigationMenuItem>
        <NavigationMenuItem>
          <NavigationMenuTrigger>Components</NavigationMenuTrigger>
          <NavigationMenuContent>
            <ul className="grid w-56 gap-1">
              <li>
                <NavigationMenuLink href="#form">Form</NavigationMenuLink>
              </li>
              <li>
                <NavigationMenuLink href="#display">Display</NavigationMenuLink>
              </li>
              <li>
                <NavigationMenuLink href="#overlay">Overlay</NavigationMenuLink>
              </li>
            </ul>
          </NavigationMenuContent>
        </NavigationMenuItem>
        <NavigationMenuItem>
          <NavigationMenuLink className={navigationMenuTriggerVariants()} href="#changelog">
            Changelog
          </NavigationMenuLink>
        </NavigationMenuItem>
      </NavigationMenuList>
    </NavigationMenu>
    // #endregion
  );
}

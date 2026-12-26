import { Button } from "@codefast/ui/button";
import {
  NavigationMenu,
  NavigationMenuItem,
  NavigationMenuLink,
  NavigationMenuList,
} from "@codefast/ui/navigation-menu";
import { Sheet, SheetClose, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@codefast/ui/sheet";
import { navigationMenuTriggerVariants } from "@codefast/ui/variants/navigation-menu";
import { MenuIcon } from "lucide-react";

const PAGES = [
  { href: "#products", title: "Products" },
  { href: "#customers", title: "Customers" },
  { href: "#pricing", title: "Pricing" },
  { href: "#guides", title: "Guides" },
  { href: "#company", title: "Company" },
  { href: "#blog", title: "Blog" },
];

export default function NavigationMenuPhone() {
  return (
    <header className="flex w-full items-center gap-2">
      <Sheet defaultOpen>
        <SheetTrigger asChild>
          <Button aria-label="Open the menu" className="lg:hidden" size="icon" variant="ghost">
            <MenuIcon />
          </Button>
        </SheetTrigger>
        <SheetContent>
          <SheetHeader>
            <SheetTitle>Menu</SheetTitle>
          </SheetHeader>
          <nav aria-label="Main" className="grid gap-1 px-1.5">
            {PAGES.map((page) => (
              <SheetClose key={page.href} asChild className="justify-start" variant="ghost">
                <a href={page.href}>{page.title}</a>
              </SheetClose>
            ))}
          </nav>
        </SheetContent>
      </Sheet>
      <a className="px-2 font-semibold" href="#home">
        Acme
      </a>
      <NavigationMenu className="max-lg:hidden">
        <NavigationMenuList>
          {PAGES.map((page) => (
            <NavigationMenuItem key={page.href}>
              <NavigationMenuLink className={navigationMenuTriggerVariants()} href={page.href}>
                {page.title}
              </NavigationMenuLink>
            </NavigationMenuItem>
          ))}
        </NavigationMenuList>
      </NavigationMenu>
    </header>
  );
}

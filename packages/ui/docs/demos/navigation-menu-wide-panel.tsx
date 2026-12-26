import {
  NavigationMenu,
  NavigationMenuContent,
  NavigationMenuItem,
  NavigationMenuLink,
  NavigationMenuList,
  NavigationMenuTrigger,
} from "@codefast/ui/navigation-menu";
import { navigationMenuTriggerVariants } from "@codefast/ui/variants/navigation-menu";

const PRODUCTS = [
  { description: "Send invoices and see who has paid.", href: "#invoices", title: "Invoices" },
  { description: "Pay your team on the same day each month.", href: "#payroll", title: "Payroll" },
  { description: "Give each team a card with a limit.", href: "#cards", title: "Cards" },
  { description: "See where the money goes, week by week.", href: "#reports", title: "Reports" },
];

export default function NavigationMenuWidePanel() {
  return (
    <header className="flex w-full items-center gap-2">
      <a className="px-2 font-semibold" href="#home">
        Acme
      </a>
      <NavigationMenu defaultValue="products">
        <NavigationMenuList>
          <NavigationMenuItem value="products">
            <NavigationMenuTrigger>Products</NavigationMenuTrigger>
            <NavigationMenuContent>
              <ul className="grid w-56 gap-1 sm:w-120 sm:grid-cols-2">
                {PRODUCTS.map((product) => (
                  <li key={product.href}>
                    <NavigationMenuLink className="flex-col items-start gap-0.5" href={product.href}>
                      <span className="font-medium">{product.title}</span>
                      <span className="text-muted-foreground">{product.description}</span>
                    </NavigationMenuLink>
                  </li>
                ))}
              </ul>
            </NavigationMenuContent>
          </NavigationMenuItem>
          <NavigationMenuItem>
            <NavigationMenuLink className={navigationMenuTriggerVariants()} href="#pricing">
              Pricing
            </NavigationMenuLink>
          </NavigationMenuItem>
        </NavigationMenuList>
      </NavigationMenu>
    </header>
  );
}

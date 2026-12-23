import { Breadcrumb, BreadcrumbItem, BreadcrumbLink, BreadcrumbList } from "@codefast/ui/breadcrumb";
import { Button } from "@codefast/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@codefast/ui/dropdown-menu";
import { Link } from "@tanstack/react-router";
import { ChevronDownIcon } from "lucide-react";

export default function RouterLinksDemo() {
  return (
    <div className="flex flex-wrap items-center gap-4">
      <Button asChild>
        <Link to="/components/form/button">A button</Link>
      </Button>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="outline">
            A menu
            <ChevronDownIcon data-icon="inline-end" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="start">
          <DropdownMenuItem asChild>
            <Link to="/components/overlay/dropdown-menu">Dropdown menu</Link>
          </DropdownMenuItem>
          <DropdownMenuItem asChild>
            <Link to="/components/overlay/context-menu">Context menu</Link>
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
      <Breadcrumb aria-label="Demo breadcrumb">
        <BreadcrumbList>
          <BreadcrumbItem>
            <BreadcrumbLink asChild>
              <Link to="/components/navigation/breadcrumb">A breadcrumb</Link>
            </BreadcrumbLink>
          </BreadcrumbItem>
        </BreadcrumbList>
      </Breadcrumb>
    </div>
  );
}

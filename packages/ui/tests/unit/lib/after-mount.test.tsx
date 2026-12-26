import { render, screen } from "@testing-library/react";
import type { ReactNode } from "react";

import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
  DropdownMenuTrigger,
} from "#components/dropdown-menu";
import { HoverCard, HoverCardContent, HoverCardTrigger } from "#components/hover-card";
import { Popover, PopoverContent, PopoverTrigger } from "#components/popover";
import { Select, SelectContent, SelectItem, SelectTrigger } from "#components/select";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "#components/tooltip";
import type { OverlayProps } from "#tests/unit/support/overlays";
import { OVERLAYS, RenameDialog } from "#tests/unit/support/overlays";

/** Each part that opens a layer, with what a test puts in it. */
const LAYERS: ReadonlyArray<[string, (props: OverlayProps) => ReactNode]> = [
  ...OVERLAYS,
  [
    "DropdownMenu",
    ({ children, ...root }) => (
      <DropdownMenu {...root}>
        <DropdownMenuTrigger>Open</DropdownMenuTrigger>
        <DropdownMenuContent>{children}</DropdownMenuContent>
      </DropdownMenu>
    ),
  ],
  [
    "HoverCard",
    ({ children, ...root }) => (
      <HoverCard {...root}>
        <HoverCardTrigger>Ada</HoverCardTrigger>
        <HoverCardContent>{children}</HoverCardContent>
      </HoverCard>
    ),
  ],
  [
    "Popover",
    ({ children, ...root }) => (
      <Popover {...root}>
        <PopoverTrigger>Open</PopoverTrigger>
        <PopoverContent>{children}</PopoverContent>
      </Popover>
    ),
  ],
  [
    "Select",
    ({ children, ...root }) => (
      <Select {...root}>
        <SelectTrigger aria-label="Fruit" />
        <SelectContent>
          <SelectItem value="fruit">{children}</SelectItem>
        </SelectContent>
      </Select>
    ),
  ],
  [
    "Tooltip",
    ({ children, ...root }) => (
      <TooltipProvider>
        <Tooltip {...root}>
          <TooltipTrigger>Save</TooltipTrigger>
          <TooltipContent>{children}</TooltipContent>
        </Tooltip>
      </TooltipProvider>
    ),
  ],
];

/** Says whether the browser draws one element over another, given that all layers have the same `z-index`. */
function isOnTop(element: Element | undefined, other: Element): boolean {
  return element !== undefined && other.compareDocumentPosition(element) === Node.DOCUMENT_POSITION_FOLLOWING;
}

describe("a layer that opens together with the one around it", () => {
  // Radix measures an open tooltip with it, and jsdom has none.
  beforeEach(() => {
    vi.stubGlobal(
      "ResizeObserver",
      class {
        disconnect(): void {}
        observe(): void {}
        unobserve(): void {}
      },
    );
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it.each(LAYERS)("lies on top of it when a dialog opens with a %s in it", (_, Layer) => {
    const { rerender } = render(<RenameDialog open={false} />);
    rerender(
      <RenameDialog open>
        <p>Around</p>
        <Layer open>Inside</Layer>
      </RenameDialog>,
    );

    expect(isOnTop(screen.getAllByText("Inside")[0], screen.getByText("Around"))).toBe(true);
  });

  it("lies on top of it when both are open from the start", () => {
    render(
      <DropdownMenu open>
        <DropdownMenuTrigger>Open</DropdownMenuTrigger>
        <DropdownMenuContent>
          <DropdownMenuItem>Around</DropdownMenuItem>
          <DropdownMenuSub open>
            <DropdownMenuSubTrigger>More</DropdownMenuSubTrigger>
            <DropdownMenuSubContent>
              <DropdownMenuItem>Inside</DropdownMenuItem>
            </DropdownMenuSubContent>
          </DropdownMenuSub>
        </DropdownMenuContent>
      </DropdownMenu>,
    );

    expect(isOnTop(screen.getByText("Inside"), screen.getByText("Around"))).toBe(true);
  });
});

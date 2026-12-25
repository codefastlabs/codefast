import { ScrollArea } from "@codefast/ui/scroll-area";

const ALBUMS = [
  ["Night drive", "The Lanterns"],
  ["Low tide", "Harbour Lights"],
  ["Paper planes", "Mira Sol"],
  ["Slow mornings", "Field Notes"],
  ["Northbound", "The Lanterns"],
  ["Glass house", "Ada Grey"],
] as const;

export default function ScrollAreaHorizontal() {
  return (
    <ScrollArea aria-label="Albums" className="w-80 rounded-md border whitespace-nowrap">
      <div className="flex w-max gap-4 p-4">
        {ALBUMS.map(([title, artist]) => (
          <figure className="shrink-0" key={title}>
            <div className="flex size-28 items-center justify-center rounded-md bg-muted text-xs text-muted-foreground">
              Cover
            </div>
            <figcaption className="pt-2 text-xs">
              <span className="font-medium">{title}</span>
              <br />
              <span className="text-muted-foreground">{artist}</span>
            </figcaption>
          </figure>
        ))}
      </div>
    </ScrollArea>
  );
}

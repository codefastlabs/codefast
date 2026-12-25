import { ScrollArea } from "@codefast/ui/scroll-area";

const CITIES = [
  "Amsterdam",
  "Bangkok",
  "Cairo",
  "Dakar",
  "Edinburgh",
  "Florence",
  "Geneva",
  "Hanoi",
  "Istanbul",
  "Jakarta",
  "Kyoto",
  "Lisbon",
];

export default function ScrollAreaAlways() {
  return (
    <ScrollArea aria-label="Cities" className="h-44 w-48 rounded-md border" type="always">
      <ul className="flex flex-col gap-2 p-4 text-sm">
        {CITIES.map((city) => (
          <li key={city}>{city}</li>
        ))}
      </ul>
    </ScrollArea>
  );
}

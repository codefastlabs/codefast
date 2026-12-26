import { Table, TableBody, TableCaption, TableCell, TableHead, TableHeader, TableRow } from "@codefast/ui/table";

const TRAINS = [
  { platform: 3, time: "08:05", to: "Harbour" },
  { platform: 1, time: "08:12", to: "Airport" },
  { platform: 4, time: "08:20", to: "Old Town" },
  { platform: 2, time: "08:31", to: "University" },
  { platform: 1, time: "08:42", to: "Airport" },
  { platform: 3, time: "08:50", to: "Lakeside" },
  { platform: 4, time: "09:03", to: "Harbour" },
  { platform: 1, time: "09:12", to: "Airport" },
  { platform: 2, time: "09:24", to: "Old Town" },
  { platform: 3, time: "09:40", to: "University" },
] as const;

const COLUMNS = ["Time", "To", "Platform"] as const;

export default function TableSticky() {
  return (
    // The box that scrolls is drawn by `Table`, so its height comes from a class on the element around it.
    <div className="w-80 *:data-[slot=table-container]:max-h-60">
      <Table>
        <TableCaption className="sr-only">Trains this morning</TableCaption>
        <TableHeader className="[&_tr]:border-0">
          <TableRow>
            {COLUMNS.map((name) => (
              // The border of a row scrolls away with it, so the line under the header is an inner shadow.
              <TableHead key={name} className="sticky top-0 bg-background shadow-[inset_0_-1px_var(--border)]">
                {name}
              </TableHead>
            ))}
          </TableRow>
        </TableHeader>
        <TableBody>
          {TRAINS.map((train) => (
            <TableRow key={train.time}>
              <TableCell className="tabular-nums">{train.time}</TableCell>
              <TableCell className="font-medium">{train.to}</TableCell>
              <TableCell>{train.platform}</TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}

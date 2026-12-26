import {
  Table,
  TableBody,
  TableCaption,
  TableCell,
  TableFooter,
  TableHead,
  TableHeader,
  TableRow,
} from "@codefast/ui/table";

const ITEMS = [
  { name: "Design review", hours: 6, total: "$720.00" },
  { name: "Frontend build", hours: 24, total: "$2,880.00" },
  { name: "Content audit", hours: 8, total: "$960.00" },
] as const;

export default function TableFooterDemo() {
  return (
    <div className="w-96">
      <Table>
        <TableCaption className="sr-only">Hours and cost of the project</TableCaption>
        <TableHeader>
          <TableRow>
            <TableHead>Task</TableHead>
            <TableHead className="text-end">Hours</TableHead>
            <TableHead className="text-end">Total</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {ITEMS.map((item) => (
            <TableRow key={item.name}>
              <TableCell>{item.name}</TableCell>
              <TableCell className="text-end">{item.hours}</TableCell>
              <TableCell className="text-end">{item.total}</TableCell>
            </TableRow>
          ))}
        </TableBody>
        <TableFooter>
          <TableRow>
            <TableCell colSpan={2}>Total</TableCell>
            <TableCell className="text-end">$4,560.00</TableCell>
          </TableRow>
        </TableFooter>
      </Table>
    </div>
  );
}

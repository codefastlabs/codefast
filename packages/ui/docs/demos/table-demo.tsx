import { Table, TableBody, TableCaption, TableCell, TableHead, TableHeader, TableRow } from "@codefast/ui/table";

const INVOICES = [
  { amount: "$250.00", id: "INV-001", status: "Paid" },
  { amount: "$150.00", id: "INV-002", status: "Pending" },
  { amount: "$350.00", id: "INV-003", status: "Unpaid" },
] as const;

export default function TableDemo() {
  return (
    <div className="w-full max-w-80">
      <Table>
        <TableCaption>Invoices from the last 30 days.</TableCaption>
        <TableHeader>
          <TableRow>
            <TableHead>Invoice</TableHead>
            <TableHead>Status</TableHead>
            <TableHead className="text-end">Amount</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {INVOICES.map((invoice) => (
            <TableRow key={invoice.id}>
              <TableCell className="font-medium">{invoice.id}</TableCell>
              <TableCell>{invoice.status}</TableCell>
              <TableCell className="text-end">{invoice.amount}</TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}

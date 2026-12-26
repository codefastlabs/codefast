import { Button } from "@codefast/ui/button";
import { Skeleton } from "@codefast/ui/skeleton";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@codefast/ui/table";
import { useEffect, useId, useState } from "react";

const INVOICES = [
  { amount: "$250.00", id: "INV-001", status: "Paid" },
  { amount: "$150.00", id: "INV-002", status: "Pending" },
  { amount: "$350.00", id: "INV-003", status: "Unpaid" },
];

export default function SkeletonTable() {
  const statusId = useId();
  const [isLoading, setIsLoading] = useState(true);

  // Stands in for a request to your server.
  useEffect(() => {
    if (!isLoading) {
      return;
    }

    const timer = setTimeout(() => {
      setIsLoading(false);
    }, 2500);

    return () => {
      clearTimeout(timer);
    };
  }, [isLoading]);

  return (
    <div className="flex w-full max-w-sm flex-col gap-3">
      <Table aria-busy={isLoading} aria-describedby={statusId} aria-label="Invoices">
        <TableHeader>
          <TableRow>
            <TableHead>Invoice</TableHead>
            <TableHead>Status</TableHead>
            <TableHead className="text-end">Amount</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {isLoading
            ? INVOICES.map(({ id }) => (
                <TableRow key={id}>
                  <TableCell>
                    <Skeleton className="h-5 w-16" />
                  </TableCell>
                  <TableCell>
                    <Skeleton className="h-5 w-14" />
                  </TableCell>
                  <TableCell>
                    <Skeleton className="ms-auto h-5 w-16" />
                  </TableCell>
                </TableRow>
              ))
            : INVOICES.map(({ amount, id, status }) => (
                <TableRow key={id}>
                  <TableCell className="font-medium">{id}</TableCell>
                  <TableCell>{status}</TableCell>
                  <TableCell className="text-end">{amount}</TableCell>
                </TableRow>
              ))}
        </TableBody>
      </Table>
      <div className="flex items-center justify-between">
        <output className="text-sm text-muted-foreground" id={statusId}>
          {isLoading ? "Loading the invoices…" : `${INVOICES.length.toString()} invoices`}
        </output>
        <Button
          aria-disabled={isLoading}
          size="sm"
          variant="outline"
          onClick={() => {
            setIsLoading(true);
          }}
        >
          Load again
        </Button>
      </div>
    </div>
  );
}

import { Field, FieldLabel } from "@codefast/ui/field";
import {
  Pagination,
  PaginationContent,
  PaginationItem,
  PaginationNext,
  PaginationPrevious,
} from "@codefast/ui/pagination";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@codefast/ui/select";
import type { MouseEvent } from "react";
import { useState } from "react";

const ROW_COUNT = 200;

export default function PaginationRowsPerPage() {
  const [page, setPage] = useState(1);
  const [rowsPerPage, setRowsPerPage] = useState(10);
  const pageCount = Math.ceil(ROW_COUNT / rowsPerPage);
  const firstRow = (page - 1) * rowsPerPage + 1;
  const lastRow = Math.min(page * rowsPerPage, ROW_COUNT);

  function goTo(event: MouseEvent<HTMLAnchorElement>, next: number) {
    event.preventDefault();
    setPage(Math.min(Math.max(next, 1), pageCount));
  }

  function changeRowsPerPage(value: string) {
    const next = Number(value);

    setRowsPerPage(next);
    // The page that holds the first row on the screen.
    setPage(Math.ceil(firstRow / next));
  }

  return (
    <div className="flex w-full flex-wrap items-center justify-between gap-4">
      <Field className="w-fit" orientation="horizontal">
        <FieldLabel htmlFor="page-size">Rows per page</FieldLabel>
        <Select value={String(rowsPerPage)} onValueChange={changeRowsPerPage}>
          <SelectTrigger className="w-20" id="page-size">
            <SelectValue />
          </SelectTrigger>
          <SelectContent align="start">
            <SelectItem value="10">10</SelectItem>
            <SelectItem value="25">25</SelectItem>
            <SelectItem value="50">50</SelectItem>
          </SelectContent>
        </Select>
      </Field>
      <div className="flex items-center gap-4">
        <output className="text-sm text-muted-foreground tabular-nums">
          {firstRow}–{lastRow} of {ROW_COUNT}
        </output>
        <Pagination className="mx-0 w-auto">
          <PaginationContent>
            <PaginationItem>
              <PaginationPrevious
                aria-disabled={page === 1}
                className="aria-disabled:pointer-events-none aria-disabled:opacity-50"
                href={`#page-${Math.max(page - 1, 1)}`}
                onClick={(event) => {
                  goTo(event, page - 1);
                }}
              />
            </PaginationItem>
            <PaginationItem>
              <PaginationNext
                aria-disabled={page === pageCount}
                className="aria-disabled:pointer-events-none aria-disabled:opacity-50"
                href={`#page-${Math.min(page + 1, pageCount)}`}
                onClick={(event) => {
                  goTo(event, page + 1);
                }}
              />
            </PaginationItem>
          </PaginationContent>
        </Pagination>
      </div>
    </div>
  );
}

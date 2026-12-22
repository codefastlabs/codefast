import {
  Pagination,
  PaginationContent,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
} from "@codefast/ui/pagination";
import type { MouseEvent } from "react";
import { useState } from "react";

const PAGE_COUNT = 5;
const PAGES = Array.from({ length: PAGE_COUNT }, (_, index) => index + 1);

export default function PaginationControlled() {
  const [page, setPage] = useState(1);

  function goTo(event: MouseEvent<HTMLAnchorElement>, next: number) {
    event.preventDefault();
    setPage(Math.min(Math.max(next, 1), PAGE_COUNT));
  }

  return (
    <div className="flex flex-col items-center gap-3">
      <p aria-live="polite" className="text-sm text-muted-foreground">
        Page {page} of {PAGE_COUNT}
      </p>
      <Pagination>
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
          {PAGES.map((number) => (
            <PaginationItem key={number}>
              <PaginationLink
                href={`#page-${number}`}
                isActive={number === page}
                onClick={(event) => {
                  goTo(event, number);
                }}
              >
                {number}
              </PaginationLink>
            </PaginationItem>
          ))}
          <PaginationItem>
            <PaginationNext
              aria-disabled={page === PAGE_COUNT}
              className="aria-disabled:pointer-events-none aria-disabled:opacity-50"
              href={`#page-${Math.min(page + 1, PAGE_COUNT)}`}
              onClick={(event) => {
                goTo(event, page + 1);
              }}
            />
          </PaginationItem>
        </PaginationContent>
      </Pagination>
    </div>
  );
}

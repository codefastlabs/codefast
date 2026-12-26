import { usePagination } from "@codefast/ui/hooks/use-pagination";
import {
  Pagination,
  PaginationContent,
  PaginationEllipsis,
  PaginationItem,
  PaginationLink,
} from "@codefast/ui/pagination";
import { useState } from "react";

export default function PaginationManyPages() {
  const [page, setPage] = useState(5);
  const entries = usePagination({ currentPage: page, resultsPerPage: 10, totalResults: 200 });

  return (
    <div className="flex flex-col items-center gap-3">
      <p aria-live="polite" className="text-sm text-muted-foreground">
        Page {page} of {entries.at(-1)}
      </p>
      <Pagination>
        <PaginationContent>
          {entries.map((entry, index) =>
            typeof entry === "number" ? (
              <PaginationItem key={entry}>
                <PaginationLink
                  href={`#page-${entry}`}
                  isActive={entry === page}
                  onClick={(event) => {
                    event.preventDefault();
                    setPage(entry);
                  }}
                >
                  {entry}
                </PaginationLink>
              </PaginationItem>
            ) : (
              <PaginationItem key={`gap-${index}`}>
                <PaginationEllipsis />
              </PaginationItem>
            ),
          )}
        </PaginationContent>
      </Pagination>
    </div>
  );
}

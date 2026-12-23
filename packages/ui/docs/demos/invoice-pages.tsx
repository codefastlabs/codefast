import { Pagination, PaginationContent, PaginationItem, PaginationLink } from "@codefast/ui/pagination";
import { createLink } from "@tanstack/react-router";

const PageLink = createLink(PaginationLink);

export function InvoicePages() {
  return (
    <Pagination>
      <PaginationContent>
        {[1, 2, 3].map((page) => (
          <PaginationItem key={page}>
            <PageLink activeProps={{ isActive: true }} search={{ page }} to="/invoices">
              {page}
            </PageLink>
          </PaginationItem>
        ))}
      </PaginationContent>
    </Pagination>
  );
}

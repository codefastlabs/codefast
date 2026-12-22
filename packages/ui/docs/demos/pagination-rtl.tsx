import {
  Pagination,
  PaginationContent,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
} from "@codefast/ui/pagination";

export default function PaginationRtl() {
  return (
    <div dir="rtl" lang="ar">
      <Pagination aria-label="ترقيم الصفحات">
        <PaginationContent>
          <PaginationItem>
            <PaginationPrevious aria-label="الصفحة السابقة" href="#page-1" text="السابق" />
          </PaginationItem>
          <PaginationItem>
            <PaginationLink href="#page-1">١</PaginationLink>
          </PaginationItem>
          <PaginationItem>
            <PaginationLink href="#page-2" isActive>
              ٢
            </PaginationLink>
          </PaginationItem>
          <PaginationItem>
            <PaginationLink href="#page-3">٣</PaginationLink>
          </PaginationItem>
          <PaginationItem>
            <PaginationNext aria-label="الصفحة التالية" href="#page-3" text="التالي" />
          </PaginationItem>
        </PaginationContent>
      </Pagination>
    </div>
  );
}

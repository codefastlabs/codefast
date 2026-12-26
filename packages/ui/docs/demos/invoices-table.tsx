import { Button } from "@codefast/ui/button";
import { Checkbox } from "@codefast/ui/checkbox";
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuTrigger,
} from "@codefast/ui/dropdown-menu";
import { InputSearch } from "@codefast/ui/input-search";
import { Table, TableBody, TableCaption, TableCell, TableHead, TableHeader, TableRow } from "@codefast/ui/table";
import {
  columnFilteringFeature,
  columnVisibilityFeature,
  createColumnHelper,
  createFilteredRowModel,
  createPaginatedRowModel,
  createSortedRowModel,
  filterFn_includesString,
  rowPaginationFeature,
  rowSelectionFeature,
  rowSortingFeature,
  sortFn_text,
  tableFeatures,
  useTable,
} from "@tanstack/react-table";
import { ArrowDownIcon, ArrowUpIcon, ChevronDownIcon, ChevronsUpDownIcon } from "lucide-react";

interface Invoice {
  readonly amount: number;
  readonly customer: string;
  readonly id: string;
}

const INVOICES: Array<Invoice> = [
  { amount: 240, customer: "Northwind", id: "INV-101" },
  { amount: 1250, customer: "Acme", id: "INV-102" },
  { amount: 90, customer: "Globex", id: "INV-103" },
  { amount: 615, customer: "Initech", id: "INV-104" },
  { amount: 380, customer: "Umbrella", id: "INV-105" },
  { amount: 72, customer: "Acme", id: "INV-106" },
  { amount: 1900, customer: "Hooli", id: "INV-107" },
  { amount: 455, customer: "Globex", id: "INV-108" },
  { amount: 130, customer: "Stark", id: "INV-109" },
];

// #region features
const features = tableFeatures({
  columnFilteringFeature,
  columnVisibilityFeature,
  filterFns: { includesString: filterFn_includesString },
  filteredRowModel: createFilteredRowModel(),
  paginatedRowModel: createPaginatedRowModel(),
  rowPaginationFeature,
  rowSelectionFeature,
  rowSortingFeature,
  sortFns: { text: sortFn_text },
  sortedRowModel: createSortedRowModel(),
});
// #endregion

const dollars = new Intl.NumberFormat("en-US", { currency: "USD", maximumFractionDigits: 0, style: "currency" });

// #region columns
const column = createColumnHelper<typeof features, Invoice>();

const columns = column.columns([
  column.display({
    cell: ({ row }) => (
      <Checkbox
        aria-label={`Select ${row.id}`}
        checked={row.getIsSelected()}
        onCheckedChange={(checked) => {
          row.toggleSelected(checked === true);
        }}
      />
    ),
    enableHiding: false,
    header: ({ table }) => (
      <Checkbox
        aria-label="Select this page"
        checked={table.getIsAllPageRowsSelected() || (table.getIsSomePageRowsSelected() && "indeterminate")}
        onCheckedChange={(checked) => {
          table.toggleAllPageRowsSelected(checked === true);
        }}
      />
    ),
    id: "select",
  }),
  column.accessor("id", { enableHiding: false, enableSorting: false, header: "Invoice" }),
  column.accessor("customer", { filterFn: "includesString", header: "Customer", sortFn: "text" }),
  column.accessor("amount", { cell: (cell) => dollars.format(cell.getValue()), header: "Amount" }),
]);
// #endregion

// #region head
const SORT_ICONS = { asc: ArrowUpIcon, desc: ArrowDownIcon, none: ChevronsUpDownIcon } as const;
// #endregion

export default function InvoicesTable() {
  // #region table
  const table = useTable({
    columns,
    data: INVOICES,
    features,
    getRowId: (invoice) => invoice.id,
    initialState: { pagination: { pageIndex: 0, pageSize: 3 } },
  });
  // #endregion

  // #region head
  const head = table.getHeaderGroups().map((group) => (
    <TableRow key={group.id}>
      {group.headers.map((header) => {
        const sorted = header.column.getIsSorted();
        const SortIcon = SORT_ICONS[sorted === false ? "none" : sorted];

        return (
          <TableHead
            key={header.id}
            aria-sort={sorted === false ? undefined : sorted === "asc" ? "ascending" : "descending"}
            className={header.column.id === "amount" ? "text-end" : undefined}
          >
            {header.column.getCanSort() ? (
              <Button
                className="-ms-2.5 -me-2 focus-visible:-outline-offset-2"
                size="sm"
                variant="ghost"
                onClick={() => header.column.toggleSorting()}
              >
                <table.FlexRender header={header} />
                <SortIcon aria-hidden />
              </Button>
            ) : (
              <table.FlexRender header={header} />
            )}
          </TableHead>
        );
      })}
    </TableRow>
  ));
  // #endregion

  // #region filter
  const customer = table.getColumn("customer");
  const filter = customer?.getFilterValue();

  const filterInput = (
    <InputSearch
      aria-label="Filter by customer"
      className="max-w-60"
      placeholder="Customer"
      value={typeof filter === "string" ? filter : ""}
      onChange={(value) => {
        customer?.setFilterValue(value);
      }}
    />
  );
  // #endregion

  // #region columns-menu
  const columnsMenu = (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button className="ms-auto" variant="outline">
          Columns
          <ChevronDownIcon data-icon="inline-end" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        {table
          .getAllLeafColumns()
          .filter((leaf) => leaf.getCanHide())
          .map((leaf) => (
            <DropdownMenuCheckboxItem
              key={leaf.id}
              checked={leaf.getIsVisible()}
              className="capitalize"
              onCheckedChange={(checked) => {
                leaf.toggleVisibility(checked);
              }}
              onSelect={(event) => {
                // The menu stays open, so people can change more than one column.
                event.preventDefault();
              }}
            >
              {leaf.id}
            </DropdownMenuCheckboxItem>
          ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
  // #endregion

  const { rows } = table.getRowModel();

  // #region pager
  const { pageIndex, pageSize } = table.state.pagination;
  const total = table.getRowCount();
  const first = pageIndex * pageSize + 1;
  const range = total === 0 ? "No invoices" : `${first}–${first + rows.length - 1} of ${total}`;

  const pager = (
    <div className="flex flex-wrap items-center gap-2">
      <output className="me-auto text-sm text-muted-foreground tabular-nums">
        {`${range}, ${table.getSelectedRowIds().length} selected`}
      </output>
      <div className="flex gap-2">
        <Button
          aria-disabled={!table.getCanPreviousPage()}
          className="aria-disabled:opacity-50"
          size="sm"
          variant="outline"
          onClick={() => {
            if (table.getCanPreviousPage()) {
              table.previousPage();
            }
          }}
        >
          Previous
        </Button>
        <Button
          aria-disabled={!table.getCanNextPage()}
          className="aria-disabled:opacity-50"
          size="sm"
          variant="outline"
          onClick={() => {
            if (table.getCanNextPage()) {
              table.nextPage();
            }
          }}
        >
          Next
        </Button>
      </div>
    </div>
  );
  // #endregion

  return (
    <div className="grid w-144 max-w-full gap-3">
      <div className="flex items-center gap-2">
        {filterInput}
        {columnsMenu}
      </div>
      <Table>
        <TableCaption className="sr-only">Invoices</TableCaption>
        <TableHeader>{head}</TableHeader>
        <TableBody>
          {rows.map((row) => (
            <TableRow key={row.id} data-selected={row.getIsSelected()}>
              {row.getVisibleCells().map((cell) => (
                <TableCell key={cell.id} className={cell.column.id === "amount" ? "text-end tabular-nums" : undefined}>
                  <table.FlexRender cell={cell} />
                </TableCell>
              ))}
            </TableRow>
          ))}
          {rows.length === 0 ? (
            <TableRow>
              <TableCell
                className="h-24 text-center text-muted-foreground"
                colSpan={table.getVisibleLeafColumns().length}
              >
                No customer matches.
              </TableCell>
            </TableRow>
          ) : null}
        </TableBody>
      </Table>
      {pager}
    </div>
  );
}

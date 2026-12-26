import { cn } from "@codefast/ui/lib/utils";
import type { JSX, ReactNode } from "react";

import { CELL_CODE_CLASS, MobileLabel, StackedTable } from "#components/stacked-table";
import { SHARED_COOKIE_DOMAIN } from "#preferences";
import { LISTED_ITEMS } from "#privacy-facts";

/**
 * What the sites keep in a visitor's browser, one row a cookie or key, then the note the page adds to it.
 *
 * @since 0.0.3
 */
export function StoredItems({ children }: { readonly children?: ReactNode }): JSX.Element {
  return (
    <div className="flex flex-col gap-4">
      <StackedTable label="What the sites store">
        <caption className="sr-only">What the {SHARED_COOKIE_DOMAIN} sites store in your browser</caption>
        <thead>
          <tr>
            <th scope="col">Name</th>
            <th scope="col">Where</th>
            <th scope="col">Lasts</th>
            <th scope="col">Purpose</th>
          </tr>
        </thead>
        <tbody>
          {LISTED_ITEMS.map((item) => (
            <tr key={item.name}>
              <td>
                <code className={cn(CELL_CODE_CLASS, "md:whitespace-nowrap")}>{item.name}</code>
              </td>
              <td>
                <MobileLabel>Where</MobileLabel>
                {item.where}
              </td>
              <td>
                <MobileLabel>Lasts</MobileLabel>
                {item.lasts}
              </td>
              <td>
                <MobileLabel>Purpose</MobileLabel>
                {item.purpose}
              </td>
            </tr>
          ))}
        </tbody>
      </StackedTable>
      {children === undefined ? null : (
        <div className="flex flex-col gap-2 text-sm text-muted-foreground">{children}</div>
      )}
    </div>
  );
}

import { cn } from "@codefast/ui/lib/utils";
import type { JSX, ReactNode } from "react";

import { useMessages } from "#messages/context";
import { CELL_CODE_CLASS, MobileLabel, StackedTable } from "#parts/stacked-table";
import { SHARED_COOKIE_DOMAIN } from "#privacy/preferences";
import { listedItems } from "#privacy/privacy-facts";

/**
 * What the sites keep in a visitor's browser, one row a cookie or key, then the note the page adds to it.
 *
 * @since 0.0.3
 */
export function StoredItems({ children }: { readonly children?: ReactNode }): JSX.Element {
  const messages = useMessages();
  const { caption, heads, label } = messages.storedItems;

  return (
    <div className="flex flex-col gap-4">
      <StackedTable label={label}>
        <caption className="sr-only">{caption(SHARED_COOKIE_DOMAIN)}</caption>
        <thead>
          <tr>
            <th scope="col">{heads.name}</th>
            <th scope="col">{heads.where}</th>
            <th scope="col">{heads.lasts}</th>
            <th scope="col">{heads.purpose}</th>
          </tr>
        </thead>
        <tbody>
          {listedItems(messages).map((item) => (
            <tr key={item.name}>
              <td>
                <code className={cn(CELL_CODE_CLASS, "md:whitespace-nowrap")}>{item.name}</code>
              </td>
              <td>
                <MobileLabel>{heads.where}</MobileLabel>
                {item.where}
              </td>
              <td>
                <MobileLabel>{heads.lasts}</MobileLabel>
                {item.lasts}
              </td>
              <td>
                <MobileLabel>{heads.purpose}</MobileLabel>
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

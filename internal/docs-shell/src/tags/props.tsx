import type { ApiPage } from "@internal/docs-api/model";
import { hasDefaults, pickProps } from "@internal/docs-api/props";
import type { TagProps } from "@internal/docs-content/vocabulary";
import type { Context, JSX } from "react";
import { createContext, use } from "react";

import { ApiInlines } from "#components/api/api-blocks";
import { Condition, DefaultCell, RequiredMark } from "#components/api/member-cells";
import { CELL_CODE_CLASS, MobileLabel, StackedTable, TableGroup } from "#components/stacked-table";
import { useEnglishLang, useMessages } from "#messages/context";

/**
 * The API page of the component a page documents, which the route has loaded with it; `undefined` on every other page.
 *
 * @since 0.0.1
 */
export const ApiPageContext: Context<ApiPage | undefined> = createContext<ApiPage | undefined>(undefined);

/**
 * Props for {@link Props}.
 *
 * @since 0.0.1
 */
export type PropsProps = TagProps<"Props">;

/**
 * The props a component page picks, part by part: each with its type, its default and the line that describes it.
 *
 * @remarks
 * Everything but the pick is read from the page's API reference, so a table cannot drift from the package. Most props
 * may be left out, so only a required one says so; without a default to show, that column goes.
 *
 * @throws Error on a page that is no component's, or when the pick names what the reference lacks.
 *
 * @since 0.0.1
 */
export function Props({ pick }: PropsProps): JSX.Element {
  const page = use(ApiPageContext);
  const { props: words } = useMessages();
  const englishLang = useEnglishLang();

  if (page === undefined) {
    throw new Error("<Props> sits only on a component's page, whose API page it reads");
  }

  const parts = pickProps(page, pick);
  const defaults = hasDefaults(parts.flatMap((part) => part.props));

  return (
    <div data-slot="props">
      <StackedTable label={words.label(page.title)}>
        <caption className="sr-only">{words.caption(page.title)}</caption>
        <thead>
          <tr>
            <th className="w-[21%]" scope="col">
              {words.prop}
            </th>
            <th className="w-[27%]" scope="col">
              {words.type}
            </th>
            {defaults ? (
              <th className="w-[14%]" scope="col">
                {words.default}
              </th>
            ) : null}
            <th scope="col">{words.description}</th>
          </tr>
        </thead>
        {parts.map((part) => (
          <TableGroup key={part.name} columns={defaults ? 4 : 3} name={part.name}>
            {part.props.map((prop) => (
              <tr key={prop.name}>
                <td>
                  <code className={CELL_CODE_CLASS}>{prop.name}</code>
                  {prop.optional ? null : <RequiredMark />}
                  <Condition member={prop} />
                </td>
                <td>
                  <MobileLabel>{words.type}</MobileLabel>
                  <code className={CELL_CODE_CLASS}>{prop.type}</code>
                </td>
                {defaults ? <DefaultCell className="md:whitespace-nowrap" member={prop} /> : null}
                <td>
                  <MobileLabel>{words.description}</MobileLabel>
                  <p className="text-pretty" lang={englishLang}>
                    <ApiInlines inlines={prop.line} />
                  </p>
                </td>
              </tr>
            ))}
          </TableGroup>
        ))}
      </StackedTable>
    </div>
  );
}

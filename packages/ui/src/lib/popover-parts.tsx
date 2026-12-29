// Only this file needs it, so a server component can still render the title and the description of a popover.
"use client";

import * as Slot from "radix-ui/slot";
import type { ComponentProps, JSX } from "react";
import { createContext, use, useLayoutEffect, useMemo, useState } from "react";

type PopoverPart = "description" | "title";

/** For each part, takes the `id` it brings, or `undefined` once that is gone. */
type PartIdSetters = Readonly<Record<PopoverPart, (id: string | undefined) => void>>;

const PartIdSettersContext = createContext<PartIdSetters | null>(null);

/**
 * Names and describes a popover by a title and a description that bring an `id` of their own.
 *
 * @remarks
 * Radix points its popover at the ids it makes, whatever the parts carry, though its dialog follows theirs.
 *
 * @since 0.20.0
 */
function NamedByParts({ children, ...props }: ComponentProps<typeof Slot.Root>): JSX.Element {
  const [descriptionId, setDescriptionId] = useState<string>();
  const [titleId, setTitleId] = useState<string>();
  const setters = useMemo(() => ({ description: setDescriptionId, title: setTitleId }), []);

  return (
    <PartIdSettersContext value={setters}>
      <Slot.Root
        {...props}
        aria-describedby={descriptionId}
        // An `undefined` would take the place of the name Radix gives.
        {...(titleId === undefined ? {} : { "aria-labelledby": titleId })}
      >
        {children}
      </Slot.Root>
    </PartIdSettersContext>
  );
}

interface PartIdProps {
  readonly id: string | undefined;
  readonly part: PopoverPart;
}

/**
 * Tells the popover around it the `id` that one of its parts brings.
 *
 * @since 0.20.0
 */
function PartId({ id, part }: PartIdProps): null {
  const setId = use(PartIdSettersContext)?.[part];

  useLayoutEffect(() => {
    if (id === undefined || setId === undefined) {
      return;
    }

    setId(id);

    return (): void => {
      setId(undefined);
    };
  }, [id, setId]);

  return null;
}

export { NamedByParts, PartId };

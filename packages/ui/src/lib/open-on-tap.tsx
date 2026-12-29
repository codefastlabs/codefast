// Only this file needs it, so a server component can still render the menu buttons that use this.
"use client";

import { composeEventHandlers, Primitive } from "radix-ui/internal";
import type { ComponentProps, JSX, MouseEvent, MouseEventHandler, PointerEvent, PointerEventHandler } from "react";
import { useEffect, useRef } from "react";

/** Whether a pointer that comes down can go on to scroll the page. */
function isFinger({ pointerType }: PointerEvent): boolean {
  return pointerType === "touch" || pointerType === "pen";
}

/**
 * Turns the event of a finger into the press of a mouse, on which Radix opens and closes a menu at once.
 */
function asMousePress(event: MouseEvent<HTMLButtonElement>): PointerEvent<HTMLButtonElement> {
  return Object.create(event, {
    // An app prevents a `click` to keep it from a link around the button, not to keep the menu shut.
    defaultPrevented: { value: false, writable: true },
    pointerType: { value: "mouse" },
  });
}

interface UseMenuPressResult {
  /** Runs after the app's handler, and for a prevented event too. */
  handleClick: MouseEventHandler<HTMLButtonElement>;
  /** Runs after the app's handler, and for a prevented event too. */
  handlePointerDown: PointerEventHandler<HTMLButtonElement>;
}

/**
 * Lets a finger open a menu with its tap, and leaves the rest to Radix.
 *
 * @param isOpen - Whether the menu is open
 * @param act - The handler by which Radix opens and closes the menu as a mouse comes down
 * @returns The handlers for the button
 */
function useMenuPress(isOpen: boolean, act: PointerEventHandler<HTMLButtonElement> | undefined): UseMenuPressResult {
  /** The kind of press that acted as it came down, up to its `click`, which then has nothing left to do. */
  const donePressRef = useRef<"closing" | "opening">(null);

  useEffect(() => {
    if (!isOpen) {
      return undefined;
    }

    return () => {
      // A modal menu keeps the `click` of the press that opened it from the button.
      if (donePressRef.current === "opening") {
        donePressRef.current = null;
      }
    };
  }, [isOpen]);

  const handlePointerDown = (event: PointerEvent<HTMLButtonElement>): void => {
    // A press that asks for a context menu does nothing here, and often has no `click`.
    if (event.button !== 0 || event.ctrlKey) {
      return;
    }

    if (isFinger(event) && !isOpen && !event.defaultPrevented) {
      donePressRef.current = null;
      return;
    }

    donePressRef.current = isOpen ? "closing" : "opening";

    if (!event.defaultPrevented) {
      act?.(isFinger(event) ? asMousePress(event) : event);
    }
  };

  const handleClick = (event: MouseEvent<HTMLButtonElement>): void => {
    // A screen reader can send the `click` alone.
    if (donePressRef.current === null) {
      act?.(asMousePress(event));
      // A row around the button would take the tap for one of its own.
      event.stopPropagation();
    }

    donePressRef.current = null;
  };

  return { handleClick, handlePointerDown };
}

type ButtonProps = ComponentProps<typeof Primitive.button>;

// A `click` of Radix's own would act on the same tap once more.
interface OpenOnTapProps extends Omit<ButtonProps, "onClick"> {
  /** The app's own, which Radix would join with the ones it gives the button. */
  readonly handlers: Pick<ButtonProps, "onClick" | "onPointerDown" | "onPointerEnter">;
}

/**
 * The button that Radix's menu trigger draws, which a finger presses with its tap.
 *
 * @remarks
 * Radix opens a menu as a pointer comes down, or as it enters the button of another menu in the bar. A finger does both
 * when it starts to scroll the page.
 *
 * @since 0.20.0
 */
function OpenOnTap({ handlers, onPointerDown, onPointerEnter, ...props }: OpenOnTapProps): JSX.Element {
  const { handleClick, handlePointerDown } = useMenuPress(props["aria-expanded"] === true, onPointerDown);

  const handlePointerEnter = (event: PointerEvent<HTMLButtonElement>): void => {
    if (!isFinger(event)) {
      onPointerEnter?.(event);
    }
  };

  return (
    <Primitive.button
      {...props}
      onClick={composeEventHandlers(handlers.onClick, handleClick, { checkForDefaultPrevented: false })}
      onPointerDown={composeEventHandlers(handlers.onPointerDown, handlePointerDown, {
        checkForDefaultPrevented: false,
      })}
      onPointerEnter={composeEventHandlers(handlers.onPointerEnter, handlePointerEnter)}
    />
  );
}

export { OpenOnTap };

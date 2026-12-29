import { useCallback, useSyncExternalStore } from "react";

/** The fieldsets that take an element out of use when they are disabled: all around it, but for one whose legend it is in. */
function getFieldsets(element: Element | null): Array<HTMLFieldSetElement> {
  const fieldsets: Array<HTMLFieldSetElement> = [];
  let fieldset = element?.closest("fieldset");

  while (fieldset) {
    const legend = [...fieldset.children].find(({ tagName }) => tagName === "LEGEND");

    if (!legend?.contains(element)) {
      fieldsets.push(fieldset);
    }

    fieldset = fieldset.parentElement?.closest("fieldset");
  }

  return fieldsets;
}

/**
 * Whether a disabled `fieldset` takes an element out of use.
 *
 * @remarks
 * A browser disables the native controls in it by itself, and tells nobody else.
 *
 * @param element - The element, or `null` until it is on the page
 *
 * @since 0.20.0
 */
function useFieldsetDisabled(element: Element | null): boolean {
  const subscribe = useCallback(
    (onChange: () => void) => {
      const observer = new MutationObserver(onChange);

      for (const fieldset of getFieldsets(element)) {
        observer.observe(fieldset, { attributeFilter: ["disabled"] });
      }

      return (): void => {
        observer.disconnect();
      };
    },
    [element],
  );

  return useSyncExternalStore(
    subscribe,
    () => getFieldsets(element).some(({ disabled }) => disabled),
    () => false,
  );
}

export { useFieldsetDisabled };

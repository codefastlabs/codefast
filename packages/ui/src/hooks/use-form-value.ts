import type { RefObject } from "react";
import { useEffect } from "react";

/**
 * What each of these fields sends in the place of its text.
 */
const valueGetters = new WeakMap<Element, (text: string) => string>();

/**
 * Puts the values of a form's fields in the place of their texts.
 */
function putValues(event: Event): void {
  const { formData, target } = event as FormDataEvent;
  const entries = [...formData];
  let next = 0;

  // The entries come in the order of the fields, so rows can share a name, and a value can look like another text.
  for (const field of (target as HTMLFormElement).elements) {
    const getValue = field.matches(":disabled") ? undefined : valueGetters.get(field);

    if (getValue) {
      const { name, value: text } = field as HTMLInputElement;
      const index = entries.findIndex(([key, entry], place) => place >= next && key === name && entry === text);

      if (index !== -1) {
        entries[index] = [name, getValue(text)];
        next = index + 1;
      }
    }
  }

  if (next === 0) {
    return;
  }

  // All of them once more, since the order can tell which row of a list each belongs to.
  for (const key of new Set(formData.keys())) {
    formData.delete(key);
  }

  for (const [key, entry] of entries) {
    formData.append(key, entry);
  }
}

/**
 * Has a form send a value in the place of the text of a field, also to an app that asks for its `FormData`.
 *
 * @param fieldRef - The field
 * @param getValue - Returns the value for the text as the form gathers what it sends, or `undefined` to send the text
 *
 * @since 0.20.0
 */
function useFormValue(
  fieldRef: RefObject<HTMLInputElement | null>,
  getValue: ((text: string) => string) | undefined,
): void {
  useEffect(() => {
    const field = fieldRef.current;

    if (!field || !getValue) {
      return;
    }

    valueGetters.set(field, getValue);

    const root = field.getRootNode();
    // The event stays inside a shadow root. Any other tree is on the page by then, also a layer that is not there yet.
    const node = "host" in root ? root : field.ownerDocument;

    // A node takes the same listener once, and calls it before those of the app.
    node.addEventListener("formdata", putValues, true);

    return (): void => {
      valueGetters.delete(field);
    };
  }, [fieldRef, getValue]);
}

export { useFormValue };

/* -----------------------------------------------------------------------------
 * Cookie helpers for jsdom: record every `document.cookie` assignment and reset the jar between tests
 * -------------------------------------------------------------------------- */

const cookieDescriptor = Object.getOwnPropertyDescriptor(Document.prototype, "cookie");

/**
 * Shadows `document.cookie` with an accessor that still reaches jsdom's jar but records each assignment, so a test can
 * assert the attributes `document.cookie` never reads back.
 */
export function recordCookieWrites(): { readonly writes: Array<string>; readonly restore: () => void } {
  const writes: Array<string> = [];

  Object.defineProperty(document, "cookie", {
    configurable: true,
    get(): string {
      return String(cookieDescriptor?.get?.call(document) ?? "");
    },
    set(value: string): void {
      writes.push(value);
      cookieDescriptor?.set?.call(document, value);
    },
  });

  return {
    writes,
    restore: (): void => {
      Reflect.deleteProperty(document, "cookie");
    },
  };
}

/** Expires every cookie visible to the document. */
export function clearCookies(): void {
  for (const pair of document.cookie.split(";")) {
    const name = pair.split("=")[0]?.trim();

    if (name) {
      document.cookie = `${name}=; Path=/; Max-Age=0`;
    }
  }
}

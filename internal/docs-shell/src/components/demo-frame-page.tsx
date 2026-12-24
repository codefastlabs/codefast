import type { JSX, RefObject } from "react";
import {
  Suspense,
  use,
  useEffect,
  useEffectEvent,
  useLayoutEffect,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";

import { demoFrameName } from "#demo-frame";
import { demoModule } from "#page-loader";

/**
 * How long a demo's overlays have to open and place themselves before the frame lets the demo move the focus.
 */
const SETTLE_MS = 500;

/**
 * How long a frame's width has to stay the same before its demo starts again at the new one.
 */
const RESIZE_MS = 150;

/**
 * An open list of options or commands: it ignores Tab, so the frame lets Tab leave it.
 */
const LIST_SELECTOR = "[role=listbox], [role=menu]";

/**
 * An open overlay, whatever it holds.
 */
const OVERLAY_SELECTOR = `[role=alertdialog], [role=dialog], ${LIST_SELECTOR}`;

/**
 * What a keyboard can stop at, for an overlay that asks for no element of its own, such as a `Drawer` without `autoFocus`.
 */
const CONTROL_SELECTOR =
  "a[href], button:not(:disabled), input:not(:disabled), textarea:not(:disabled), [tabindex='0']";

function stopPropagation(event: Event): void {
  event.stopPropagation();
}

function doNothing(): void {}

interface HoldStillProps {
  /** Takes the element the demo first tried to focus, which is where its overlay wants the keyboard to start. */
  readonly onFirstFocus: (element: HTMLElement) => void;
}

/**
 * Keeps an overlay that opens with its demo from moving the page around the frame, for as long as this is mounted.
 *
 * @remarks
 * - An overlay focuses its content as it opens, and focus inside a frame leaves the page. The body is inert, so nothing
 *   in it takes the focus by any call, `select` included, and Tab passes the frame by.
 * - `focus` notes the first element asked for, so {@link useKeyboardEntry} can go there once a visitor tabs in.
 * - `scrollIntoView` also scrolls the page a same-origin frame is in, so it does nothing.
 * - It renders before the demo, so its layout effect runs before any of the demo's.
 */
function HoldStill({ onFirstFocus }: HoldStillProps): null {
  const noteFirstFocus = useEffectEvent(onFirstFocus);

  useLayoutEffect(() => {
    const nativeFocus = Object.getOwnPropertyDescriptor(HTMLElement.prototype, "focus");
    let isNoted = false;

    document.body.inert = true;
    HTMLElement.prototype.scrollIntoView = doNothing;
    HTMLElement.prototype.focus = function focus(this: HTMLElement) {
      if (!isNoted && this !== document.body) {
        isNoted = true;
        noteFirstFocus(this);
      }
    };

    return () => {
      document.body.inert = false;
      Reflect.deleteProperty(HTMLElement.prototype, "scrollIntoView");

      if (nativeFocus) {
        Object.defineProperty(HTMLElement.prototype, "focus", nativeFocus);
      }
    };
  }, []);

  return null;
}

/**
 * Leaves the wheel and touch events of a frame to the page around it.
 *
 * @remarks
 * A modal overlay cancels the ones outside it, on the document, which would stop the page from scrolling under the
 * pointer. The window takes them first, so they are never cancelled.
 */
function passScrollToPage(): () => void {
  window.addEventListener("wheel", stopPropagation, { capture: true });
  window.addEventListener("touchmove", stopPropagation, { capture: true });

  return () => {
    window.removeEventListener("wheel", stopPropagation, { capture: true });
    window.removeEventListener("touchmove", stopPropagation, { capture: true });
  };
}

/**
 * Lets a visitor tab into a frame's open overlay and out again.
 *
 * @remarks
 * - **In.** The demo has not taken the focus, so Tab would land on the trigger the overlay covers. It goes to the
 *   element the overlay asked for instead. The overlays do not hear of it, since each closes when the focus lands
 *   outside it, and an example may show several.
 * - **Out.** A menu or a listbox cancels Tab, which would hold a visitor who only passes by. The frame takes the key
 *   first and is inert while the browser looks for the next stop, so that stop is in the page.
 * - **Away.** A menu or a listbox closes when its window loses the focus, and then takes the focus back to its trigger.
 *   The frame's window does not tell it.
 */
function useKeyboardEntry(firstFocus: RefObject<HTMLElement | null>): void {
  // Before the overlays add their own listeners in an effect, so that this one hears of the focus first.
  useLayoutEffect(() => {
    let isEntering = false;
    const enterOverlay = (event: FocusEvent): void => {
      const { relatedTarget, target } = event;

      if (relatedTarget !== null && !isEntering) {
        return;
      }

      event.stopImmediatePropagation();

      if (isEntering || !(target instanceof HTMLElement)) {
        return;
      }

      if (target.matches(":focus-visible") && !target.closest(OVERLAY_SELECTOR)) {
        const wanted = firstFocus.current?.isConnected
          ? firstFocus.current
          : document.querySelector(OVERLAY_SELECTOR)?.querySelector<HTMLElement>(CONTROL_SELECTOR);

        isEntering = true;
        wanted?.focus({ preventScroll: true });
        isEntering = false;
      }
    };
    const leaveList = (event: KeyboardEvent): void => {
      if (event.key === "Tab" && event.target instanceof Element && event.target.closest(LIST_SELECTOR)) {
        event.stopPropagation();
        document.body.inert = true;
        setTimeout(() => {
          document.body.inert = false;
        });
      }
    };
    const keepBlur = (event: Event): void => {
      // An element's own `blur` passes through here on its way down, and the demo needs it.
      if (!(event.target instanceof Node)) {
        event.stopImmediatePropagation();
      }
    };

    document.addEventListener("focusin", enterOverlay);
    window.addEventListener("keydown", leaveList, { capture: true });
    window.addEventListener("blur", keepBlur, { capture: true });

    return () => {
      document.removeEventListener("focusin", enterOverlay);
      window.removeEventListener("keydown", leaveList, { capture: true });
      window.removeEventListener("blur", keepBlur, { capture: true });
    };
  }, [firstFocus]);
}

/**
 * How many times the frame has changed width, for a demo that starts again each time.
 *
 * @remarks
 * An open `Select` closes when its window resizes and takes the focus back to its trigger, out of the page. The window
 * takes the event first, and the demo opens again at the new width.
 */
function useWidthChanges(): number {
  const [changes, setChanges] = useState(0);

  useEffect(() => {
    let width = window.innerWidth;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const restart = (event: Event): void => {
      event.stopImmediatePropagation();
      clearTimeout(timer);
      timer = setTimeout(() => {
        if (window.innerWidth !== width) {
          width = window.innerWidth;
          setChanges((count) => count + 1);
        }
      }, RESIZE_MS);
    };

    window.addEventListener("resize", restart, { capture: true });

    return () => {
      clearTimeout(timer);
      window.removeEventListener("resize", restart, { capture: true });
    };
  }, []);

  return changes;
}

interface FramedDemoProps {
  readonly name: string;
  readonly onSettle: () => void;
}

function FramedDemo({ name, onSettle }: FramedDemoProps): JSX.Element {
  const { default: Component } = use(demoModule(name));
  const settle = useEffectEvent(onSettle);

  useEffect(() => {
    const timer = setTimeout(() => {
      settle();
    }, SETTLE_MS);

    return () => {
      clearTimeout(timer);
    };
  }, []);

  return <Component />;
}

function subscribeToNothing(): () => void {
  return doNothing;
}

function frameName(): string | undefined {
  return demoFrameName(window.location.search);
}

function serverFrameName(): undefined {
  return undefined;
}

/**
 * The body of the demo frame's page: the demo its query names, at the top of the frame so a list has room to open
 * under its trigger.
 *
 * @remarks
 * The page is prerendered once, empty, for every demo: the query is only known in the browser. A demo therefore never
 * shows a state it only has before hydration, such as a `Select` whose trigger does not name its default value yet.
 *
 * @since 0.0.1
 */
export function DemoFramePage(): JSX.Element {
  const name = useSyncExternalStore(subscribeToNothing, frameName, serverFrameName);
  const run = useWidthChanges();
  const [settledRun, setSettledRun] = useState<number>();
  const firstFocus = useRef<HTMLElement>(null);

  useEffect(passScrollToPage, []);
  useKeyboardEntry(firstFocus);

  return (
    <main className="flex justify-center px-6 py-10">
      {settledRun === run ? null : (
        <HoldStill
          key={run}
          onFirstFocus={(element) => {
            firstFocus.current = element;
          }}
        />
      )}
      {name === undefined ? null : (
        <Suspense>
          <FramedDemo
            key={run}
            name={name}
            onSettle={() => {
              setSettledRun(run);
            }}
          />
        </Suspense>
      )}
    </main>
  );
}

import type { JSX } from "react";
import { Suspense, use, useEffect, useEffectEvent, useLayoutEffect, useState, useSyncExternalStore } from "react";

import { demoFrameName } from "#demo-frame";
import { demoModule } from "#page-loader";

/**
 * How long a demo's overlays have to open and place themselves before the frame lets anything take focus.
 */
const SETTLE_MS = 500;

function stopPropagation(event: Event): void {
  event.stopPropagation();
}

function doNothing(): void {}

/**
 * Keeps an overlay that opens with its demo from moving the page around the frame, for as long as this is mounted.
 *
 * @remarks
 * - An overlay focuses its content as it opens, and focus inside a frame leaves the page. Focusing an element in an
 *   inert body does nothing.
 * - `scrollIntoView` also scrolls the page a same-origin frame is in, so a method that does nothing shadows it.
 * - It renders before the demo, so its layout effect runs before any of the demo's.
 */
function HoldStill(): null {
  useLayoutEffect(() => {
    HTMLElement.prototype.scrollIntoView = doNothing;
    document.body.inert = true;

    return () => {
      Reflect.deleteProperty(HTMLElement.prototype, "scrollIntoView");
      document.body.inert = false;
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
 */
export function DemoFramePage(): JSX.Element {
  const name = useSyncExternalStore(subscribeToNothing, frameName, serverFrameName);
  const [isSettled, setIsSettled] = useState(false);

  useEffect(passScrollToPage, []);

  return (
    <main className="flex justify-center px-6 py-10">
      {isSettled ? null : <HoldStill />}
      {name === undefined ? null : (
        <Suspense>
          <FramedDemo
            name={name}
            onSettle={() => {
              setIsSettled(true);
            }}
          />
        </Suspense>
      )}
    </main>
  );
}

import { act, createEvent, fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ReactNode } from "react";
import { renderToString } from "react-dom/server";
import { onTestFinished, vi } from "vitest";

import { Carousel, CarouselContent, CarouselItem, CarouselNext, CarouselPrevious } from "#components/carousel";
import type { CarouselProps } from "#components/carousel";
import { DirectionProvider } from "#components/direction";
import { Popover, PopoverContent, PopoverTrigger } from "#components/popover";
import { addStylesheet } from "#tests/unit/support/stylesheet";

// Embla needs real layout, so stub it: the api is controllable and we capture
// the options it was constructed with to assert direction is forwarded.
const mocks = vi.hoisted(() => {
  const scrollNext = vi.fn();
  const scrollPrev = vi.fn();
  const bounds = { next: true, previous: true };

  return {
    bounds,
    scrollNext,
    scrollPrev,
    options: vi.fn(),
    api: {
      scrollNext,
      scrollPrev,
      canScrollNext: () => bounds.next,
      canScrollPrev: () => bounds.previous,
      on: vi.fn(),
      off: vi.fn(),
    },
  };
});

vi.mock("embla-carousel-react", () => ({
  default: (options: unknown) => {
    mocks.options(options);

    return [vi.fn(), mocks.api];
  },
}));

function renderCarousel(dir: "ltr" | "rtl") {
  render(
    <DirectionProvider dir={dir}>
      <Carousel>
        <CarouselContent>
          <CarouselItem>1</CarouselItem>
          <CarouselItem>2</CarouselItem>
        </CarouselContent>
      </Carousel>
    </DirectionProvider>,
  );

  return screen.getByRole("region");
}

interface CarouselWithButtonsProps extends CarouselProps {
  slide?: ReactNode;
}

function CarouselWithButtons({ slide = 1, ...props }: CarouselWithButtonsProps) {
  return (
    <Carousel {...props}>
      <CarouselContent>
        <CarouselItem>{slide}</CarouselItem>
        <CarouselItem>2</CarouselItem>
      </CarouselContent>
      <CarouselPrevious />
      <CarouselNext />
    </Carousel>
  );
}

// Moves the bounds and tells the carousel, as Embla does after each slide.
function select(bounds: Partial<typeof mocks.bounds>) {
  Object.assign(mocks.bounds, bounds);
  act(() => {
    for (const [event, listener] of mocks.api.on.mock.calls) {
      if (event === "select") {
        listener();
      }
    }
  });
}

const getNextButton = () => screen.getByRole("button", { name: "Next slide" });
const getPreviousButton = () => screen.getByRole("button", { name: "Previous slide" });

describe("carousel", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.bounds.next = true;
    mocks.bounds.previous = true;
  });

  describe("scroll bounds", () => {
    test("re-reads them when embla emits select", () => {
      mocks.bounds.previous = false;

      render(<CarouselWithButtons />);

      expect(getPreviousButton()).toHaveAttribute("aria-disabled", "true");

      select({ previous: true });

      expect(getPreviousButton()).toHaveAttribute("aria-disabled", "false");
    });

    test("removes every embla listener it adds on unmount", () => {
      const { unmount } = render(
        <Carousel>
          <CarouselContent>
            <CarouselItem>1</CarouselItem>
          </CarouselContent>
        </Carousel>,
      );

      expect(mocks.api.on).toHaveBeenCalledWith("reInit", expect.any(Function));
      expect(mocks.api.on).toHaveBeenCalledWith("select", expect.any(Function));

      unmount();

      expect(mocks.api.off).toHaveBeenCalledTimes(mocks.api.on.mock.calls.length);
      for (const [event, listener] of mocks.api.on.mock.calls) {
        expect(mocks.api.off).toHaveBeenCalledWith(event, listener);
      }
    });
  });

  describe("the buttons", () => {
    test.each([
      ["last", "next", getNextButton, "ArrowLeft", mocks.scrollPrev],
      ["first", "previous", getPreviousButton, "ArrowRight", mocks.scrollNext],
    ] as const)(
      "keep the focus at the %s slide, where the arrow key back still works",
      async (_end, bound, getButton, key, scrollBack) => {
        const user = userEvent.setup();

        render(<CarouselWithButtons />);
        await user.click(getButton());
        select({ [bound]: false });

        // The browser takes the focus off a button that turns `disabled`.
        expect(getButton()).toBeEnabled();
        expect(getButton()).toHaveFocus();

        await user.keyboard(`{${key}}`);

        expect(scrollBack).toHaveBeenCalledTimes(1);
      },
    );

    test("do nothing when pressed at the end", async () => {
      const user = userEvent.setup();
      const onClick = vi.fn();

      mocks.bounds.next = false;
      render(
        <Carousel>
          <CarouselNext onClick={onClick} />
        </Carousel>,
      );
      await user.click(getNextButton());
      await user.keyboard("{Enter} ");

      expect(onClick).not.toHaveBeenCalled();
      expect(mocks.scrollNext).not.toHaveBeenCalled();
    });

    test("fade at the end and still catch the press, which would else go to what is beneath", async () => {
      await addStylesheet();
      mocks.bounds.next = false;
      render(<CarouselWithButtons />);

      expect(getComputedStyle(getNextButton()).opacity).toBe("0.5");
      expect(getComputedStyle(getNextButton()).pointerEvents).not.toBe("none");
      expect(getComputedStyle(getPreviousButton()).opacity).not.toBe("0.5");

      select({ next: true, previous: false });

      expect(getComputedStyle(getPreviousButton()).opacity).toBe("0.5");
      expect(getComputedStyle(getPreviousButton()).pointerEvents).not.toBe("none");
      expect(getComputedStyle(getNextButton()).opacity).not.toBe("0.5");
    });

    test.each(["horizontal", "vertical"] as const)("move under a press only while they work, %s", (orientation) => {
      const pressOf = (button: HTMLElement) => [...button.classList].filter((name) => name.startsWith("active:"));

      mocks.bounds.previous = false;
      render(<CarouselWithButtons orientation={orientation} />);

      expect(pressOf(getPreviousButton())).toEqual([]);
      expect(pressOf(getNextButton())).toHaveLength(1);

      select({ next: false, previous: true });

      expect(pressOf(getPreviousButton())).toHaveLength(1);
      expect(pressOf(getNextButton())).toEqual([]);
    });

    test("run an onClick of the caller's beside the scrolling, which it can stop", async () => {
      const user = userEvent.setup();
      const order: Array<string> = [];

      mocks.scrollNext.mockImplementationOnce(() => order.push("scroll"));
      render(
        <Carousel>
          <CarouselPrevious
            onClick={(event) => {
              event.preventDefault();
            }}
          />
          <CarouselNext onClick={() => order.push("caller")} />
        </Carousel>,
      );
      await user.click(getNextButton());

      expect(order).toEqual(["caller", "scroll"]);

      await user.click(getPreviousButton());

      expect(mocks.scrollPrev).not.toHaveBeenCalled();
    });

    test("say they are off in the server's page, and keep a focus that comes before embla", () => {
      const container = document.createElement("div");

      document.body.append(container);
      onTestFinished(() => container.remove());
      container.innerHTML = renderToString(<CarouselWithButtons />);

      const nextButton = getNextButton();

      expect(nextButton).toHaveAttribute("aria-disabled", "true");

      nextButton.focus();
      render(<CarouselWithButtons />, { container, hydrate: true });

      expect(getNextButton()).toBe(nextButton);
      expect(nextButton).toHaveAttribute("aria-disabled", "false");
      expect(nextButton).toHaveFocus();
    });
  });

  describe("keyboard navigation", () => {
    test("advances with ArrowRight and retreats with ArrowLeft in LTR", () => {
      const region = renderCarousel("ltr");

      fireEvent.keyDown(region, { key: "ArrowRight" });
      expect(mocks.scrollNext).toHaveBeenCalledTimes(1);
      expect(mocks.scrollPrev).not.toHaveBeenCalled();

      fireEvent.keyDown(region, { key: "ArrowLeft" });
      expect(mocks.scrollPrev).toHaveBeenCalledTimes(1);
    });

    test("mirrors arrow keys in RTL so ArrowLeft advances", () => {
      const region = renderCarousel("rtl");

      fireEvent.keyDown(region, { key: "ArrowLeft" });
      expect(mocks.scrollNext).toHaveBeenCalledTimes(1);
      expect(mocks.scrollPrev).not.toHaveBeenCalled();

      fireEvent.keyDown(region, { key: "ArrowRight" });
      expect(mocks.scrollPrev).toHaveBeenCalledTimes(1);
    });

    test("follows opts.direction, as embla does", () => {
      render(<CarouselWithButtons opts={{ direction: "rtl" }} />);

      fireEvent.keyDown(getNextButton(), { key: "ArrowLeft" });

      expect(mocks.scrollNext).toHaveBeenCalledTimes(1);
    });

    test.each([
      ["a text field", <input key="slide" aria-label="on the slide" />],
      ["a slider", <input key="slide" aria-label="on the slide" type="range" />],
      ["a link", <a key="slide" aria-label="on the slide" href="#there" />],
      [
        "a field in a popover",
        <Popover key="slide" open>
          <PopoverTrigger>Open</PopoverTrigger>
          <PopoverContent>
            <input aria-label="on the slide" />
          </PopoverContent>
        </Popover>,
      ],
    ])("leaves the arrow keys to %s on a slide", (_part, slide) => {
      render(<CarouselWithButtons slide={slide} />);

      const part = screen.getByLabelText("on the slide");
      const press = createEvent.keyDown(part, { key: "ArrowRight" });

      fireEvent(part, press);

      expect(press.defaultPrevented).toBe(false);
      expect(mocks.scrollNext).not.toHaveBeenCalled();
    });

    test.each(["altKey", "ctrlKey", "metaKey", "shiftKey"])("leaves an arrow with %s to the browser", (modifier) => {
      render(<CarouselWithButtons />);

      for (const part of [screen.getByRole("region"), getNextButton()]) {
        const press = createEvent.keyDown(part, { key: "ArrowRight", [modifier]: true });

        fireEvent(part, press);

        expect(press.defaultPrevented).toBe(false);
      }

      expect(mocks.scrollNext).not.toHaveBeenCalled();
    });

    test("moves the carousel on a slide without the one around it", () => {
      render(
        <Carousel>
          <CarouselContent>
            <CarouselItem>
              <CarouselWithButtons />
            </CarouselItem>
          </CarouselContent>
        </Carousel>,
      );

      fireEvent.keyDown(getNextButton(), { key: "ArrowRight" });

      expect(mocks.scrollNext).toHaveBeenCalledTimes(1);
    });

    test("runs a key handler of the caller's beside the scrolling, which it can stop", () => {
      const onKeyDown = vi.fn();

      render(
        <Carousel onKeyDown={onKeyDown} onKeyDownCapture={onKeyDown}>
          <CarouselPrevious
            onKeyDown={(event) => {
              event.preventDefault();
            }}
          />
          <CarouselNext />
        </Carousel>,
      );

      fireEvent.keyDown(getNextButton(), { key: "ArrowRight" });
      fireEvent.keyDown(screen.getByRole("region"), { key: "ArrowRight" });

      expect(onKeyDown).toHaveBeenCalledTimes(4);
      expect(mocks.scrollNext).toHaveBeenCalledTimes(2);

      fireEvent.keyDown(getPreviousButton(), { key: "ArrowLeft" });

      expect(mocks.scrollPrev).not.toHaveBeenCalled();
    });
  });

  describe("embla options", () => {
    test("forwards the resolved reading direction to embla", () => {
      renderCarousel("rtl");

      expect(mocks.options).toHaveBeenCalledWith(expect.objectContaining({ direction: "rtl" }));
    });

    test("jumps between slides under reduced motion, and keeps breakpoints of its own", () => {
      render(<Carousel opts={{ breakpoints: { "(min-width: 48rem)": { slidesToScroll: 2 } } }} />);

      expect(mocks.options).toHaveBeenCalledWith(
        expect.objectContaining({
          breakpoints: {
            "(min-width: 48rem)": { slidesToScroll: 2 },
            "(prefers-reduced-motion: reduce)": { duration: 0 },
          },
        }),
      );
    });

    test("lets an explicit opts.direction override the context", () => {
      render(
        <DirectionProvider dir="rtl">
          <Carousel opts={{ direction: "ltr" }}>
            <CarouselContent>
              <CarouselItem>1</CarouselItem>
            </CarouselContent>
          </Carousel>
        </DirectionProvider>,
      );

      expect(mocks.options).toHaveBeenCalledWith(expect.objectContaining({ direction: "ltr" }));
    });
  });

  describe("vertical", () => {
    test.each([
      ["orientation", { orientation: "vertical" }],
      ["opts.axis", { opts: { axis: "y" } }],
    ] as const)("set through %s, scrolls on Up and Down and leaves Left and Right alone", (_source, props) => {
      render(
        <Carousel {...props}>
          <CarouselContent>
            <CarouselItem>1</CarouselItem>
          </CarouselContent>
        </Carousel>,
      );
      const region = screen.getByRole("region");

      expect(mocks.options).toHaveBeenLastCalledWith(expect.objectContaining({ axis: "y" }));

      fireEvent.keyDown(region, { key: "ArrowRight" });
      fireEvent.keyDown(region, { key: "ArrowLeft" });

      expect(mocks.scrollNext).not.toHaveBeenCalled();
      expect(mocks.scrollPrev).not.toHaveBeenCalled();

      fireEvent.keyDown(region, { key: "ArrowDown" });

      expect(mocks.scrollNext).toHaveBeenCalledTimes(1);

      fireEvent.keyDown(region, { key: "ArrowUp" });

      expect(mocks.scrollPrev).toHaveBeenCalledTimes(1);
    });
  });
});

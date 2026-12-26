import { render } from "@testing-library/react";
import type { AriaAttributes, ReactElement } from "react";

import { Checkbox } from "#components/checkbox";
import { CheckboxCards, CheckboxCardsItem } from "#components/checkbox-cards";
import { CheckboxGroup, CheckboxGroupItem } from "#components/checkbox-group";
import { InputOTP, InputOTPGroup, InputOTPSlot } from "#components/input-otp";
import { Label } from "#components/label";
import { RadioCards, RadioCardsItem } from "#components/radio-cards";
import { RadioGroup, RadioGroupItem } from "#components/radio-group";
import { Slider } from "#components/slider";
import { addStylesheet } from "#tests/unit/support/stylesheet";

type Invalid = Pick<AriaAttributes, "aria-invalid">;

interface Control {
  readonly draw: (root: Invalid, items?: Invalid) => ReactElement;
  /** Selects what a person sees of the control. */
  readonly seen: string;
}

const CONTROLS: Readonly<Record<string, Control>> = {
  CheckboxCards: {
    draw: (root, items) => (
      <CheckboxCards defaultValue={["b"]} {...root}>
        <CheckboxCardsItem value="a" {...items} />
        <CheckboxCardsItem value="b" {...items} />
      </CheckboxCards>
    ),
    seen: '[data-slot="checkbox-card-item"]',
  },
  CheckboxGroup: {
    draw: (root, items) => (
      <CheckboxGroup defaultValue={["b"]} {...root}>
        <CheckboxGroupItem value="a" {...items} />
        <Label>A</Label>
        <CheckboxGroupItem value="b" {...items} />
      </CheckboxGroup>
    ),
    seen: '[data-slot="checkbox-group-item"], [data-slot="label"]',
  },
  InputOTP: {
    draw: (root, items) => (
      <InputOTP maxLength={2} {...root}>
        <InputOTPGroup>
          <InputOTPSlot index={0} {...items} />
          <InputOTPSlot index={1} {...items} />
        </InputOTPGroup>
      </InputOTP>
    ),
    seen: '[data-slot="input-otp-group"], [data-slot="input-otp-slot"]',
  },
  RadioCards: {
    draw: (root, items) => (
      <RadioCards defaultValue="b" {...root}>
        <RadioCardsItem value="a" {...items} />
        <RadioCardsItem value="b" {...items} />
      </RadioCards>
    ),
    seen: '[data-slot="radio-card-item"]',
  },
  RadioGroup: {
    draw: (root, items) => (
      <RadioGroup defaultValue="b" {...root}>
        <RadioGroupItem value="a" {...items} />
        <Label>A</Label>
        <RadioGroupItem value="b" {...items} />
      </RadioGroup>
    ),
    seen: '[data-slot="radio-group-item"], [data-slot="label"]',
  },
};

interface Look {
  readonly border: string;
  /** The ring, without the shadows an element has at all times. */
  readonly ring: string | undefined;
  readonly text: string;
}

/** Draws a control, and reads how each of its parts looks by the compiled stylesheet. */
function looksOf(ui: ReactElement, seen: string): ReadonlyArray<Look> {
  const { container, unmount } = render(ui);
  const looks = [...container.querySelectorAll(seen)].map((element) => {
    const { borderTopColor, boxShadow, color } = getComputedStyle(element);

    return { border: borderTopColor, ring: /[a-z]+\([^)]+\) 0px 0px 0px 3px/.exec(boxShadow)?.[0], text: color };
  });

  unmount();

  return looks;
}

describe("an error", () => {
  beforeAll(addStylesheet);

  beforeEach(() => {
    // The controls read both on mount, and jsdom has neither.
    vi.stubGlobal(
      "ResizeObserver",
      class {
        disconnect(): void {}
        observe(): void {}
        unobserve(): void {}
      },
    );
    document.elementFromPoint = (): null => null;
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  describe.each(["light", "dark"])("in the %s color scheme", (scheme) => {
    beforeAll(() => {
      document.documentElement.classList.toggle("dark", scheme === "dark");
    });

    test.each(Object.entries(CONTROLS))("on the root of %s shows as it does on each item", (_, { draw, seen }) => {
      const onItems = looksOf(draw({}, { "aria-invalid": true }), seen);

      expect(onItems).not.toStrictEqual(looksOf(draw({}), seen));
      expect(looksOf(draw({ "aria-invalid": true }), seen)).toStrictEqual(onItems);
    });

    test.each([
      ["one thumb", [40]],
      ["two thumbs", [20, 80]],
    ])("on a Slider with %s gives each the border and the ring of an invalid Checkbox", (_, value) => {
      const [checkbox] = looksOf(<Checkbox aria-invalid />, '[data-slot="checkbox"]');
      const { border, ring } = checkbox ?? {};

      expect(ring).toBeDefined();
      expect(looksOf(<Slider aria-invalid defaultValue={value} />, '[data-slot="slider-thumb"]')).toMatchObject(
        value.map(() => ({ border, ring })),
      );
    });

    test.each([
      ...Object.entries(CONTROLS),
      ["Slider", { draw: (root) => <Slider {...root} />, seen: '[data-slot="slider-thumb"]' }] as [string, Control],
    ])("that is `false` on the root of %s looks like none", (_, { draw, seen }) => {
      expect(looksOf(draw({ "aria-invalid": false }), seen)).toStrictEqual(looksOf(draw({}), seen));
    });
  });

  test("on one slot of an InputOTP leaves the others as they are", () => {
    const [group, wrong, right] = looksOf(
      <InputOTP maxLength={2}>
        <InputOTPGroup>
          <InputOTPSlot aria-invalid index={0} />
          <InputOTPSlot index={1} />
        </InputOTPGroup>
      </InputOTP>,
      '[data-slot="input-otp-group"], [data-slot="input-otp-slot"]',
    );

    expect(group?.ring).toBeDefined();
    expect(wrong?.border).not.toBe(right?.border);
  });
});

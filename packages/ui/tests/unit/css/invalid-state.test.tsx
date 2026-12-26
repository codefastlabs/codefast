import { render } from "@testing-library/react";
import type { AriaAttributes, ReactElement } from "react";

import { Checkbox } from "#components/checkbox";
import { CheckboxCards, CheckboxCardsItem } from "#components/checkbox-cards";
import { CheckboxGroup, CheckboxGroupItem } from "#components/checkbox-group";
import {
  InputNumber,
  InputNumberDecrement,
  InputNumberField,
  InputNumberIncrement,
  InputNumberStepper,
} from "#components/input-number";
import { InputOTP, InputOTPGroup, InputOTPSlot } from "#components/input-otp";
import { Label } from "#components/label";
import { Radio } from "#components/radio";
import { RadioCards, RadioCardsItem } from "#components/radio-cards";
import { RadioGroup, RadioGroupItem } from "#components/radio-group";
import { Slider } from "#components/slider";
import { Toggle } from "#components/toggle";
import { ToggleGroup, ToggleGroupItem } from "#components/toggle-group";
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
  InputNumber: {
    draw: (root, items) => (
      <InputNumber {...root}>
        <InputNumberField {...items} />
        <InputNumberStepper />
      </InputNumber>
    ),
    seen: '[data-slot="input-number"], [data-slot="input-number-stepper"]',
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
  ToggleGroup: {
    draw: (root, items) => (
      <ToggleGroup defaultValue="b" type="single" variant="outline" {...root}>
        <ToggleGroupItem value="a" {...items} />
        <ToggleGroupItem value="b" {...items} />
      </ToggleGroup>
    ),
    seen: '[data-slot="toggle-group-item"]',
  },
};

interface Look {
  readonly border: string;
  readonly fill: string;
  /** The ring, without the shadows an element has at all times. */
  readonly ring: string | undefined;
  readonly text: string;
}

/** Draws a control, and reads how each of its parts looks by the compiled stylesheet. */
function looksOf(ui: ReactElement, seen: string): ReadonlyArray<Look> {
  const { container, unmount } = render(ui);
  const looks = [...container.querySelectorAll(seen)].map((element) => {
    const { backgroundColor, borderTopColor, boxShadow, color } = getComputedStyle(element);
    const ring = /[a-z]+\([^)]+\) 0px 0px 0px 3px/.exec(boxShadow)?.[0];

    return { border: borderTopColor, fill: backgroundColor, ring, text: color };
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

    test("on a Toggle shows the border and the ring of an invalid Checkbox", () => {
      const [checkbox] = looksOf(<Checkbox aria-invalid />, '[data-slot="checkbox"]');
      const { border, ring } = checkbox ?? {};

      expect(ring).toBeDefined();
      expect(looksOf(<Toggle aria-invalid variant="outline" />, '[data-slot="toggle"]')).toMatchObject([
        { border, ring },
      ]);
    });

    test("on a joined ToggleGroup rings the bar once, not each item over the next", () => {
      const [checkbox] = looksOf(<Checkbox aria-invalid />, '[data-slot="checkbox"]');
      const { border, ring } = checkbox ?? {};
      const [bar, ...items] = looksOf(
        <ToggleGroup aria-invalid spacing={0} type="multiple" variant="outline">
          <ToggleGroupItem value="a" />
          <ToggleGroupItem value="b" />
        </ToggleGroup>,
        '[data-slot="toggle-group"], [data-slot="toggle-group-item"]',
      );

      expect(ring).toBeDefined();
      expect(bar?.ring).toBe(ring);
      expect(items).toMatchObject([
        { border, ring: undefined },
        { border, ring: undefined },
      ]);
    });

    test("on an InputNumber draws the lines beside its buttons as its border", () => {
      const { container } = render(
        <InputNumber aria-invalid>
          <InputNumberDecrement />
          <InputNumberField />
          <InputNumberStepper />
          <InputNumberIncrement />
        </InputNumber>,
      );
      const [root, decrement, , stepper, , , increment] = [...container.querySelectorAll("[data-slot]")].map(
        (element) => getComputedStyle(element),
      );
      const border = /([a-z]+\([^)]+\)) 0px 0px 0px 1px inset/.exec(root?.boxShadow ?? "")?.[1];

      expect(border).toBeDefined();
      expect([
        decrement?.borderInlineEndColor,
        stepper?.borderInlineStartColor,
        increment?.borderInlineStartColor,
      ]).toStrictEqual([border, border, border]);
    });

    test("on a checked Radio shows as it does on a checked RadioGroupItem", () => {
      const [item] = looksOf(
        <RadioGroup defaultValue="a">
          <RadioGroupItem aria-invalid value="a" />
        </RadioGroup>,
        '[data-slot="radio-group-item"]',
      );
      const { border, fill, ring } = item ?? {};

      expect(ring).toBeDefined();
      expect(looksOf(<Radio aria-invalid defaultChecked />, '[data-slot="radio"]')).toMatchObject([
        { border, fill, ring },
      ]);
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

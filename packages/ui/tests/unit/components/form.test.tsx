import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { JSX, ReactElement, ReactNode } from "react";
import { Profiler, Suspense, useEffect } from "react";
import { hydrateRoot } from "react-dom/client";
import { renderToString } from "react-dom/server";
import { useForm } from "react-hook-form";

import { Checkbox } from "#components/checkbox";
import { CheckboxCards } from "#components/checkbox-cards";
import { CheckboxGroup } from "#components/checkbox-group";
import { Form, FormControl, FormDescription, FormField, FormItem, FormLabel, FormMessage } from "#components/form";
import { Input } from "#components/input";
import { InputGroup, InputGroupInput, InputGroupTextarea } from "#components/input-group";
import { InputNumber, InputNumberField } from "#components/input-number";
import { InputOTP } from "#components/input-otp";
import { InputPassword } from "#components/input-password";
import { InputSearch } from "#components/input-search";
import { NativeSelect } from "#components/native-select";
import { Radio } from "#components/radio";
import { RadioCards } from "#components/radio-cards";
import { RadioGroup } from "#components/radio-group";
import { Slider } from "#components/slider";
import { Switch } from "#components/switch";
import { Textarea } from "#components/textarea";
import { ToggleGroup } from "#components/toggle-group";
import { addStylesheet } from "#tests/unit/support/stylesheet";

interface Values {
  email: string;
}

function EmailForm({ children }: { readonly children?: ReactNode }): JSX.Element {
  const form = useForm<Values>({ defaultValues: { email: "" } });

  return (
    <Form {...form}>
      <form
        onSubmit={(event) => {
          void form.handleSubmit(() => {})(event);
        }}
      >
        <FormField
          control={form.control}
          name="email"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Email</FormLabel>
              <FormControl>
                <input {...field} />
              </FormControl>
              {children}
            </FormItem>
          )}
          rules={{ required: "Enter your email." }}
        />
        <button type="submit">Send</button>
      </form>
    </Form>
  );
}

interface OneFieldFormProps {
  readonly children: ReactNode;
  readonly error?: string;
  readonly label?: ReactElement;
}

/** A field with a label, if one is given, and whatever holds its `FormControl`. */
function OneFieldForm({ children, error, label }: OneFieldFormProps): JSX.Element {
  const form = useForm();
  const { setError } = form;

  useEffect(() => {
    if (error !== undefined) {
      setError("field", { message: error });
    }
  }, [error, setError]);

  return (
    <Form {...form}>
      <FormField
        control={form.control}
        name="field"
        render={() => (
          <FormItem>
            {label}
            {children}
          </FormItem>
        )}
      />
    </Form>
  );
}

/** Draws a control, with `wrap` around the element that `FormControl` goes on. */
type DrawControl = (wrap: (element: ReactElement) => ReactElement) => ReactElement;

const CONTROLS = {
  Checkbox: (wrap) => wrap(<Checkbox />),
  CheckboxCards: (wrap) => wrap(<CheckboxCards />),
  CheckboxGroup: (wrap) => wrap(<CheckboxGroup />),
  Input: (wrap) => wrap(<Input />),
  InputGroupInput: (wrap) => <InputGroup>{wrap(<InputGroupInput />)}</InputGroup>,
  InputGroupTextarea: (wrap) => <InputGroup>{wrap(<InputGroupTextarea />)}</InputGroup>,
  InputNumber: (wrap) =>
    wrap(
      <InputNumber>
        <InputNumberField />
      </InputNumber>,
    ),
  InputNumberField: (wrap) => <InputNumber>{wrap(<InputNumberField />)}</InputNumber>,
  InputOTP: (wrap) => wrap(<InputOTP maxLength={1}>{null}</InputOTP>),
  InputPassword: (wrap) => wrap(<InputPassword />),
  InputSearch: (wrap) => wrap(<InputSearch />),
  NativeSelect: (wrap) => wrap(<NativeSelect />),
  Radio: (wrap) => wrap(<Radio />),
  RadioCards: (wrap) => wrap(<RadioCards />),
  RadioGroup: (wrap) => wrap(<RadioGroup />),
  Slider: (wrap) => wrap(<Slider />),
  Switch: (wrap) => wrap(<Switch />),
  Textarea: (wrap) => wrap(<Textarea />),
  ToggleGroup: (wrap) => wrap(<ToggleGroup type="multiple" />),
} satisfies Readonly<Record<string, DrawControl>>;

function inFormControl(element: ReactElement): ReactElement {
  return <FormControl>{element}</FormControl>;
}

/** How long a busy computer may take for what is there in a moment. */
const PATIENCE = { timeout: 4000 };

function wait(milliseconds: number): Promise<void> {
  return new Promise((resolve) => {
    setTimeout(resolve, milliseconds);
  });
}

/** Lists the slots in a tree, in order, but for the one of the item around the control. */
function slotsIn(ui: ReactElement): ReadonlyArray<string | undefined> {
  const { container, unmount } = render(ui);
  const slots = [...container.querySelectorAll<HTMLElement>("[data-slot]")]
    .map(({ dataset }) => dataset["slot"])
    .filter((slot) => slot !== "form-item");

  unmount();

  return slots;
}

describe("form", () => {
  test("leaves the control undescribed when the item has no description or message", () => {
    render(
      <EmailForm>
        <FormMessage />
      </EmailForm>,
    );

    expect(screen.getByLabelText("Email")).not.toHaveAttribute("aria-describedby");
  });

  test("describes the control by the description that is rendered", () => {
    render(
      <EmailForm>
        <FormDescription>We never share it.</FormDescription>
      </EmailForm>,
    );

    expect(screen.getByLabelText("Email")).toHaveAccessibleDescription("We never share it.");
  });

  test("describes the control by a message's helper text, which is not an alert", () => {
    render(
      <EmailForm>
        <FormMessage>Use your work address.</FormMessage>
      </EmailForm>,
    );

    expect(screen.getByLabelText("Email")).toHaveAccessibleDescription("Use your work address.");
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });

  test.each([
    ["of its own", { description: "hint", message: "error" }],
    ["that is undefined", { description: undefined, message: undefined }],
  ])("describes the control by a description and a message, each with an id %s", async (_, ids) => {
    const user = userEvent.setup();

    render(
      <EmailForm>
        <FormDescription id={ids.description}>We never share it.</FormDescription>
        <FormMessage id={ids.message} />
      </EmailForm>,
    );

    await user.click(screen.getByRole("button", { name: "Send" }));

    await waitFor(() => {
      expect(screen.getByLabelText("Email")).toHaveAccessibleDescription("We never share it. Enter your email.");
    });
  });

  test("announces an error and adds it to the description, then drops both once fixed", async () => {
    const user = userEvent.setup();
    render(
      <EmailForm>
        <FormDescription>We never share it.</FormDescription>
        <FormMessage />
      </EmailForm>,
    );
    const input = screen.getByLabelText("Email");

    await user.click(screen.getByRole("button", { name: "Send" }));

    expect(await screen.findByRole("alert")).toHaveTextContent("Enter your email.");
    // The message joins the description in the render after the one that shows it.
    await waitFor(() => {
      expect(input).toHaveAccessibleDescription("We never share it. Enter your email.");
    });

    await user.type(input, "ada@example.com");

    await waitFor(() => {
      expect(screen.queryByRole("alert")).not.toBeInTheDocument();
    });
    await waitFor(() => {
      expect(input.getAttribute("aria-describedby")?.split(" ")).toHaveLength(1);
    });
  });

  test.each([
    [
      "a native control",
      <>
        <FormLabel>Name</FormLabel>
        {inFormControl(<Input />)}
      </>,
    ],
    [
      "a group",
      <>
        <FormLabel>Name</FormLabel>
        {inFormControl(<RadioGroup />)}
      </>,
    ],
    [
      "a control with an id of its own",
      <>
        <FormLabel>Name</FormLabel>
        {inFormControl(<Input id="name" />)}
      </>,
    ],
    [
      "a group before its label",
      <>
        {inFormControl(<RadioGroup />)}
        <FormLabel>Name</FormLabel>
      </>,
    ],
  ])("comes to rest around %s when it hydrates in a Suspense boundary", async (_, parts) => {
    const onRender = vi.fn();
    const container = document.createElement("div");
    const page = (
      <Suspense>
        <Profiler id="form" onRender={onRender}>
          <OneFieldForm>
            {parts}
            <FormDescription>We never share it.</FormDescription>
          </OneFieldForm>
        </Profiler>
      </Suspense>
    );

    document.body.append(container);
    container.innerHTML = renderToString(page);
    // `act` would wait for ever on a form that never stops rendering.
    vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", false);

    const root = hydrateRoot(container, page);

    onTestFinished(() => {
      root.unmount();
      container.remove();
      vi.unstubAllGlobals();
    });

    await waitFor(() => {
      expect(screen.getByLabelText("Name")).toHaveAccessibleDescription("We never share it.");
    }, PATIENCE);
    // The last renders are late on a busy computer. A form that never comes to rest has no such moment at all.
    await waitFor(async () => {
      onRender.mockClear();
      await wait(100);
      expect(onRender).not.toHaveBeenCalled();
    }, PATIENCE);
  });

  test("a description outside an item names itself in the error", () => {
    const error = vi.spyOn(console, "error").mockImplementation(() => {});

    expect(() => render(<FormDescription>Alone</FormDescription>)).toThrow(/`FormDescription` must be used within/);
    error.mockRestore();
  });

  describe("around a control", () => {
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

    test.each(Object.entries(CONTROLS))("%s keeps its data-slot", (_, draw) => {
      const alone = slotsIn(draw((element) => element));

      expect(alone).not.toHaveLength(0);
      expect(slotsIn(<OneFieldForm>{draw(inFormControl)}</OneFieldForm>)).toStrictEqual(alone);
    });

    test.each([
      ["InputGroupInput", "input-group"],
      ["InputGroupTextarea", "input-group"],
      ["InputPassword", "input-password"],
      ["InputSearch", "input-search"],
    ] as const)("%s shows its focus ring", async (name, group) => {
      await addStylesheet();

      const user = userEvent.setup();
      const { container } = render(<OneFieldForm>{CONTROLS[name](inFormControl)}</OneFieldForm>);

      await user.tab();

      const { outlineStyle, outlineWidth } = getComputedStyle(
        container.querySelector(`[data-slot="${group}"]`) ?? container,
      );

      expect({ outlineStyle, outlineWidth }).toStrictEqual({ outlineStyle: "solid", outlineWidth: "2px" });
    });

    test.each([
      ["CheckboxCards", "group", () => <CheckboxCards />],
      ["CheckboxGroup", "group", () => <CheckboxGroup />],
      ["RadioCards", "radiogroup", () => <RadioCards />],
      ["RadioGroup", "radiogroup", () => <RadioGroup />],
      ["a single ToggleGroup", "radiogroup", () => <ToggleGroup type="single" />],
      ["a multiple ToggleGroup", "toolbar", () => <ToggleGroup type="multiple" />],
      ["a Slider with one thumb", "slider", () => <Slider />],
      ["a Slider with two thumbs", "group", () => <Slider defaultValue={[20, 80]} />],
    ] as const)("names %s by the label", (_, role, draw) => {
      render(<OneFieldForm label={<FormLabel>Plan</FormLabel>}>{inFormControl(draw())}</OneFieldForm>);

      expect(screen.getByRole(role, { name: "Plan" })).toBeInTheDocument();
    });

    test.each([
      ["InputNumber", "spinbutton", () => CONTROLS.InputNumber((element) => element)],
      ["RadioGroup", "radiogroup", () => <RadioGroup />],
      ["a ToggleGroup", "radiogroup", () => <ToggleGroup type="single" />],
    ] as const)("describes %s, and says that it is wrong, where a screen reader looks", async (_, role, draw) => {
      render(
        <OneFieldForm error="Pick one.">
          {inFormControl(draw())}
          <FormMessage />
        </OneFieldForm>,
      );

      await waitFor(() => {
        expect(screen.getByRole(role)).toHaveAccessibleDescription("Pick one.");
      });
      expect(screen.getByRole(role)).toBeInvalid();
    });

    test.each([
      ["of its own", "plan"],
      ["that is undefined", undefined],
    ])("names a group by a label with an id %s", (_, id) => {
      render(<OneFieldForm label={<FormLabel id={id}>Plan</FormLabel>}>{inFormControl(<RadioGroup />)}</OneFieldForm>);

      expect(screen.getByRole("radiogroup", { name: "Plan" })).toBeInTheDocument();
    });

    test.each([
      ["on the control", () => inFormControl(<Input id="email" />)],
      ["on FormControl", () => <FormControl id="email">{<Input />}</FormControl>],
      ["on the control, but undefined", () => inFormControl(<Input id={undefined} />)],
      ["on FormControl, but undefined", () => <FormControl id={undefined}>{<Input />}</FormControl>],
    ])("a press on the label reaches a control with an id %s", async (_, draw) => {
      const user = userEvent.setup();

      render(<OneFieldForm label={<FormLabel>Email</FormLabel>}>{draw()}</OneFieldForm>);
      await user.click(screen.getByText("Email"));

      expect(screen.getByRole("textbox", { name: "Email" })).toHaveFocus();
      expect(screen.getByRole("textbox")).not.toHaveAttribute("aria-labelledby");
    });

    test("a press on the label reaches the control as its id changes, goes and comes back", async () => {
      const user = userEvent.setup();
      const label = <FormLabel>Email</FormLabel>;
      const { rerender } = render(<OneFieldForm label={label}>{inFormControl(<Input id="work" />)}</OneFieldForm>);

      for (const props of [{ id: "home" }, {}, { id: "work" }]) {
        rerender(<OneFieldForm label={label}>{inFormControl(<Input {...props} />)}</OneFieldForm>);
        screen.getByRole("textbox").blur();
        await user.click(screen.getByText("Email"));

        expect(screen.getByRole("textbox")).toHaveFocus();
      }
    });

    test("names a group with an id of its own", () => {
      render(
        <OneFieldForm label={<FormLabel>Plan</FormLabel>}>{inFormControl(<RadioGroup id="plans" />)}</OneFieldForm>,
      );

      expect(screen.getByRole("radiogroup", { name: "Plan" })).toHaveAttribute("id", "plans");
    });

    test("points a group at the label only while there is one", () => {
      const group = inFormControl(<RadioGroup />);
      const { rerender } = render(<OneFieldForm>{group}</OneFieldForm>);

      expect(screen.getByRole("radiogroup")).not.toHaveAttribute("aria-labelledby");

      rerender(<OneFieldForm label={<FormLabel>Plan</FormLabel>}>{group}</OneFieldForm>);

      expect(screen.getByRole("radiogroup", { name: "Plan" })).toBeInTheDocument();

      rerender(<OneFieldForm>{group}</OneFieldForm>);

      expect(screen.getByRole("radiogroup")).not.toHaveAttribute("aria-labelledby");
    });

    test("names a group that takes the place of a native control, and leaves the next native one alone", () => {
      const label = <FormLabel>Plan</FormLabel>;
      const { rerender } = render(<OneFieldForm label={label}>{inFormControl(<NativeSelect />)}</OneFieldForm>);

      rerender(<OneFieldForm label={label}>{inFormControl(<RadioGroup />)}</OneFieldForm>);

      expect(screen.getByRole("radiogroup", { name: "Plan" })).toBeInTheDocument();

      rerender(<OneFieldForm label={label}>{inFormControl(<NativeSelect />)}</OneFieldForm>);

      expect(screen.getByRole("combobox", { name: "Plan" })).not.toHaveAttribute("aria-labelledby");
    });

    test.each([
      ["aria-label", () => <RadioGroup aria-label="Billing" />],
      ["aria-labelledby", () => <RadioGroup aria-labelledby="billing" />],
    ] as const)("leaves a group the name its own %s gives it", (_, draw) => {
      render(
        <>
          <p id="billing">Billing</p>
          <OneFieldForm label={<FormLabel>Plan</FormLabel>}>{inFormControl(draw())}</OneFieldForm>
        </>,
      );

      expect(screen.getByRole("radiogroup", { name: "Billing" })).toBeInTheDocument();
    });

    test.each([
      ["Checkbox", "checkbox", () => <Checkbox />],
      ["Input", "textbox", () => <Input />],
      ["InputNumber", "spinbutton", () => CONTROLS.InputNumber((element) => element)],
      ["InputSearch", "searchbox", () => <InputSearch />],
      ["NativeSelect", "combobox", () => <NativeSelect />],
    ] as const)("leaves %s, a native control, the name `htmlFor` gives it", (_, role, draw) => {
      const { container } = render(
        <OneFieldForm label={<FormLabel>Plan</FormLabel>}>{inFormControl(draw())}</OneFieldForm>,
      );

      expect(screen.getByRole(role, { name: "Plan" })).toBeInTheDocument();
      expect(container.querySelector("[aria-labelledby]")).not.toBeInTheDocument();
    });
  });
});

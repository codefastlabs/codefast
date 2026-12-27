import { render, screen } from "@testing-library/react";
import type { ComponentType, ReactElement } from "react";

import { Command, CommandInput } from "#components/command";
import { Input } from "#components/input";
import { InputGroupInput, InputGroupTextarea } from "#components/input-group";
import { InputNumber, InputNumberField } from "#components/input-number";
import { InputPassword } from "#components/input-password";
import { InputSearch } from "#components/input-search";
import { SidebarInput } from "#components/sidebar";
import { Textarea } from "#components/textarea";
import type * as root from "#index";

type Root = typeof root;

/** The parts that take a `placeholder`. */
type WithPlaceholder = {
  [Part in keyof Root]: Root[Part] extends ComponentType<infer Props>
    ? "placeholder" extends keyof Props
      ? Part
      : never
    : never;
}[keyof Root];

/** Those whose placeholder the browser draws: a radio has none to show, and the other two draw theirs themselves. */
type TextField = Exclude<WithPlaceholder, "InputOTP" | "Radio" | "SelectValue">;

const FIELDS: Readonly<Record<TextField, ReactElement>> = {
  CommandInput: (
    <Command>
      <CommandInput placeholder="Name" />
    </Command>
  ),
  Input: <Input placeholder="Name" />,
  InputGroupInput: <InputGroupInput placeholder="Name" />,
  InputGroupTextarea: <InputGroupTextarea placeholder="Name" />,
  InputNumberField: (
    <InputNumber>
      <InputNumberField placeholder="Name" />
    </InputNumber>
  ),
  InputPassword: <InputPassword placeholder="Name" />,
  InputSearch: <InputSearch placeholder="Name" />,
  SidebarInput: <SidebarInput placeholder="Name" />,
  Textarea: <Textarea placeholder="Name" />,
};

describe("a placeholder", () => {
  // Without a color of its own it is half of the text's, which is too faint on a light page.
  test.each(Object.entries(FIELDS))("of %s has the color of secondary text", (_, field) => {
    render(field);

    expect(screen.getByPlaceholderText("Name")).toHaveClass("placeholder:text-muted-foreground");
  });
});

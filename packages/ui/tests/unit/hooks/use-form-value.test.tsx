import { render, screen } from "@testing-library/react";
import type { ComponentProps, JSX } from "react";
import { useRef } from "react";
import { createPortal } from "react-dom";

import { useFormValue } from "#hooks/use-form-value";
import { gatherFormData } from "#tests/unit/support/form-data";

interface FieldProps extends Pick<ComponentProps<"input">, "disabled" | "form"> {
  readonly text: string;
  readonly value?: string;
}

function Field({ disabled, form, text, value }: FieldProps): JSX.Element {
  const fieldRef = useRef<HTMLInputElement>(null);

  useFormValue(fieldRef, value === undefined ? undefined : () => value);

  return <input ref={fieldRef} aria-label="Seats" defaultValue={text} disabled={disabled} form={form} name="seats" />;
}

const getForm = (name?: string): HTMLFormElement =>
  screen.getByRole<HTMLFormElement>("form", name === undefined ? {} : { name });

describe("useFormValue", () => {
  // The first test, since the page keeps listening after a field that was on it.
  test("sends it from a layer that comes onto the page later, to a form that is outside it", () => {
    const layer = document.createElement("div");

    render(<form aria-label="Order" id="order" />);
    render(<Field form="order" text="1,500" value="1500" />, { container: layer });
    document.body.append(layer);

    expect(gatherFormData(getForm())).toEqual([["seats", "1500"]]);

    layer.remove();
  });

  test("sends the value before the app hears of the event", () => {
    const heard: Array<FormDataEntryValue | null> = [];

    render(
      <form aria-label="Order">
        <Field text="1,500" value="1500" />
      </form>,
    );
    getForm().addEventListener("formdata", ({ formData }) => {
      heard.push(formData.get("seats"));
    });

    expect(gatherFormData(getForm())).toEqual([["seats", "1500"]]);
    expect(heard).toEqual(["1500"]);
  });

  test("leaves what the app has put in the place of a text by then", () => {
    render(
      <form aria-label="Order">
        <Field text="1,500" value="1500" />
        <Field text="2,500" value="2500" />
      </form>,
    );

    const putOwn = ({ formData }: FormDataEvent): void => {
      formData.delete("seats");
      formData.append("seats", "1,500");
      formData.append("seats", "7");
    };

    window.addEventListener("formdata", putOwn, true);

    expect(gatherFormData(getForm())).toEqual([
      ["seats", "1500"],
      ["seats", "7"],
    ]);

    window.removeEventListener("formdata", putOwn, true);
  });

  test("sends the latest value, and the text without one", () => {
    const { rerender } = render(
      <form aria-label="Order">
        <Field text="1,500" value="1500" />
      </form>,
    );

    rerender(
      <form aria-label="Order">
        <Field text="1,500" value="1501" />
      </form>,
    );

    expect(gatherFormData(getForm())).toEqual([["seats", "1501"]]);

    rerender(
      <form aria-label="Order">
        <Field text="1,500" />
      </form>,
    );

    expect(gatherFormData(getForm())).toEqual([["seats", "1,500"]]);
  });

  test("sends it to the form that the field names, and not to the one around it", () => {
    render(
      <>
        <form aria-label="Around">
          <Field form="order" text="1,500" value="1500" />
        </form>
        <form aria-label="Order" id="order" />
      </>,
    );

    expect(gatherFormData(getForm("Around"))).toEqual([]);
    expect(gatherFormData(getForm("Order"))).toEqual([["seats", "1500"]]);
  });

  test("sends it from a shadow root", () => {
    const host = document.body.appendChild(document.createElement("div"));
    const form = host.attachShadow({ mode: "open" }).appendChild(document.createElement("form"));

    render(createPortal(<Field text="1,500" value="1500" />, form));

    expect(gatherFormData(form)).toEqual([["seats", "1500"]]);

    host.remove();
  });

  test("keeps apart the rows of a form that share a name and a text", () => {
    render(
      <form aria-label="Order">
        <Field disabled text="1.234" value="off" />
        <Field text="1,234" value="1.234" />
        <Field text="1.234" value="1234" />
        <Field text="1.234" />
      </form>,
    );

    expect(gatherFormData(getForm())).toEqual([
      ["seats", "1.234"],
      ["seats", "1234"],
      ["seats", "1.234"],
    ]);
  });
});

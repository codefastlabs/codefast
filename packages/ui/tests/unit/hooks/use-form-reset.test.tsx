import { fireEvent, render, screen } from "@testing-library/react";
import type { ComponentProps, JSX } from "react";
import { useRef } from "react";
import { createPortal } from "react-dom";

import { useFormReset } from "#hooks/use-form-reset";

interface FieldProps extends Pick<ComponentProps<"input">, "form"> {
  readonly onReset: () => void;
}

function Field({ form, onReset }: FieldProps): JSX.Element {
  const fieldRef = useRef<HTMLInputElement>(null);

  useFormReset(fieldRef, onReset);

  return <input ref={fieldRef} aria-label="Name" form={form} />;
}

function Group({ onReset }: Pick<FieldProps, "onReset">): JSX.Element {
  const groupRef = useRef<HTMLDivElement>(null);

  useFormReset(groupRef, onReset);

  return <div ref={groupRef} />;
}

const handleReset = vi.fn<() => void>();

function resetForm(name: string): void {
  fireEvent.reset(screen.getByRole("form", { name }));
}

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  vi.useRealTimers();
  handleReset.mockClear();
});

describe("useFormReset", () => {
  test("hears of a reset once, and after the app", () => {
    const heard: Array<string> = [];

    render(
      <form
        aria-label="Profile"
        onReset={() => {
          heard.push("app");
        }}
      >
        <Field
          onReset={() => {
            heard.push("field");
          }}
        />
      </form>,
    );
    resetForm("Profile");
    vi.runAllTimers();

    expect(heard).toEqual(["app", "field"]);
  });

  test("hears of a reset that the app stops", () => {
    render(
      <form
        aria-label="Profile"
        onReset={(event) => {
          event.stopPropagation();
        }}
      >
        <Field onReset={handleReset} />
      </form>,
    );
    resetForm("Profile");
    vi.runAllTimers();

    expect(handleReset).toHaveBeenCalledTimes(1);
  });

  test("hears of two resets in one task as of one", () => {
    render(
      <form
        aria-label="Profile"
        onReset={(event) => {
          event.stopPropagation();
        }}
      >
        <Field onReset={handleReset} />
      </form>,
    );
    resetForm("Profile");
    resetForm("Profile");
    vi.runAllTimers();

    expect(handleReset).toHaveBeenCalledTimes(1);
  });

  test("does not answer a reset once the field is gone", () => {
    const { rerender } = render(
      <form
        aria-label="Profile"
        onReset={(event) => {
          event.stopPropagation();
        }}
      >
        <Field onReset={handleReset} />
      </form>,
    );

    resetForm("Profile");
    resetForm("Profile");
    rerender(<form aria-label="Profile" />);
    vi.runAllTimers();

    expect(handleReset).not.toHaveBeenCalled();
  });

  test("goes by the form that the field belongs to, wherever it stands", () => {
    render(
      <>
        <form aria-label="Profile" id="profile" />
        <form aria-label="Search">
          <Field form="profile" onReset={handleReset} />
        </form>
      </>,
    );
    resetForm("Search");
    vi.runAllTimers();

    expect(handleReset).not.toHaveBeenCalled();

    resetForm("Profile");

    expect(handleReset).toHaveBeenCalledTimes(1);
  });

  test("goes by a form outside its layer, also when that comes on the page after the field", () => {
    const layer = document.createElement("div");

    render(
      <>
        <form aria-label="Profile" id="profile" />
        {createPortal(<Field form="profile" onReset={handleReset} />, layer)}
      </>,
    );
    document.body.append(layer);
    resetForm("Profile");

    expect(handleReset).toHaveBeenCalledTimes(1);

    layer.remove();
  });

  test("goes by the form around a group, which belongs to none itself", () => {
    render(
      <form aria-label="Profile">
        <Group onReset={handleReset} />
      </form>,
    );
    resetForm("Profile");

    expect(handleReset).toHaveBeenCalledTimes(1);
  });
});

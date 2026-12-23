import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { JSX, ReactNode } from "react";
import { useForm } from "react-hook-form";

import { Form, FormControl, FormDescription, FormField, FormItem, FormLabel, FormMessage } from "#components/form";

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

  test("a description outside an item names itself in the error", () => {
    const error = vi.spyOn(console, "error").mockImplementation(() => {});

    expect(() => render(<FormDescription>Alone</FormDescription>)).toThrow(/`FormDescription` must be used within/);
    error.mockRestore();
  });
});

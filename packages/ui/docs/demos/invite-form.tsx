// #region form
import { Alert, AlertDescription } from "@codefast/ui/alert";
import { Button } from "@codefast/ui/button";
import { Form, FormControl, FormDescription, FormField, FormItem, FormLabel, FormMessage } from "@codefast/ui/form";
import { Input } from "@codefast/ui/input";
import { Textarea } from "@codefast/ui/textarea";
import { zodResolver } from "@hookform/resolvers/zod";
import { useState } from "react";
import { useForm } from "react-hook-form";

import { inviteSchema } from "./invite-schema";
import type { Invite } from "./invite-schema";
// #endregion

/** Stands in for the server function: `ada@example.com` is taken, and `down@example.com` makes it fail. */
async function sendInvite({ data }: { readonly data: Invite }): Promise<{ emailError?: string }> {
  await new Promise((resolve) => {
    setTimeout(resolve, 600);
  });

  if (data.email === "down@example.com") {
    throw new Error("The mail service does not answer.");
  }

  return data.email === "ada@example.com" ? { emailError: "ada@example.com is already a member." } : {};
}

// #region form
export default function InviteForm() {
  const [invited, setInvited] = useState<string>();
  const form = useForm<Invite>({
    defaultValues: { email: "", note: "" },
    resolver: zodResolver(inviteSchema),
  });
  const { errors, isSubmitting } = form.formState;

  async function invite(data: Invite) {
    setInvited(undefined);

    try {
      const { emailError } = await sendInvite({ data });

      if (emailError !== undefined) {
        form.setError("email", { message: emailError }, { shouldFocus: true });

        return;
      }

      form.reset();
      setInvited(data.email);
    } catch {
      form.setError("root", { message: "The invite was not sent. Try again in a minute." });
    }
  }

  return (
    <Form {...form}>
      <form
        className="grid w-80 max-w-full gap-4"
        noValidate
        onSubmit={(event) => {
          event.preventDefault();

          if (!isSubmitting) {
            void form.handleSubmit(invite)(event);
          }
        }}
      >
        <FormField
          control={form.control}
          name="email"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Email</FormLabel>
              <FormControl>
                <Input autoComplete="off" type="email" {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <FormField
          control={form.control}
          name="note"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Note</FormLabel>
              <FormControl>
                <Textarea {...field} />
              </FormControl>
              <FormDescription>Optional. It goes above the link in the invite.</FormDescription>
              <FormMessage />
            </FormItem>
          )}
        />
        {errors.root?.message === undefined ? null : (
          <Alert variant="destructive">
            <AlertDescription>{errors.root.message}</AlertDescription>
          </Alert>
        )}
        <div className="flex flex-wrap items-center gap-3">
          <Button aria-disabled={isSubmitting} type="submit">
            {isSubmitting ? "Sending…" : "Send invite"}
          </Button>
          <output className="text-sm text-muted-foreground">
            {invited === undefined ? null : `Invited ${invited}.`}
          </output>
        </div>
      </form>
    </Form>
  );
}
// #endregion

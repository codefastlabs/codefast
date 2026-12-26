import { Button } from "@codefast/ui/button";
import { Form, FormControl, FormDescription, FormField, FormItem, FormLabel, FormMessage } from "@codefast/ui/form";
import { Input } from "@codefast/ui/input";
import { useState } from "react";
import { useForm } from "react-hook-form";

interface ProfileValues {
  username: string;
}

export default function FormDemo() {
  const [savedName, setSavedName] = useState<string>();
  const form = useForm<ProfileValues>({ defaultValues: { username: "" } });

  return (
    <Form {...form}>
      <form
        className="grid w-72 gap-4"
        noValidate
        onSubmit={(event) => {
          setSavedName(undefined);
          void form.handleSubmit(({ username }) => {
            setSavedName(username);
          })(event);
        }}
      >
        <FormField
          control={form.control}
          name="username"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Username</FormLabel>
              <FormControl>
                <Input placeholder="ada" {...field} />
              </FormControl>
              <FormDescription>Your public display name.</FormDescription>
              <FormMessage />
            </FormItem>
          )}
          rules={{ minLength: { message: "Use at least 2 characters.", value: 2 }, required: "Enter a username." }}
        />
        <div className="flex flex-wrap items-center gap-3">
          <Button type="submit">Save</Button>
          <output className="text-sm text-muted-foreground">
            {savedName === undefined ? null : `Saved as ${savedName}.`}
          </output>
        </div>
      </form>
    </Form>
  );
}

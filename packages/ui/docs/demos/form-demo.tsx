// #region usage
import { Button } from "@codefast/ui/button";
import { Form, FormControl, FormDescription, FormField, FormItem, FormLabel, FormMessage } from "@codefast/ui/form";
import { Input } from "@codefast/ui/input";
import { useForm } from "react-hook-form";

interface ProfileValues {
  username: string;
}
// #endregion

export default function FormDemo() {
  // #region usage
  const form = useForm<ProfileValues>({ defaultValues: { username: "" } });
  // #endregion

  return (
    // #region usage
    <Form {...form}>
      <form
        className="grid w-72 gap-4"
        noValidate
        onSubmit={(event) => {
          void form.handleSubmit(() => {
            form.reset();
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
        <Button className="justify-self-start" type="submit">
          Save
        </Button>
      </form>
    </Form>
    // #endregion
  );
}

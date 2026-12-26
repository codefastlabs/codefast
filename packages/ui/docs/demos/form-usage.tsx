// #region usage
import { Button } from "@codefast/ui/button";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@codefast/ui/form";
import { Input } from "@codefast/ui/input";
import { useForm } from "react-hook-form";
// #endregion

export default function FormUsage() {
  // #region usage
  const form = useForm({ defaultValues: { username: "" } });
  // #endregion

  return (
    // #region usage
    <Form {...form}>
      <form
        onSubmit={(event) => {
          void form.handleSubmit((values) => {
            console.log(values); // { username: "ada" }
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
                <Input {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
          rules={{ required: "Enter a username." }}
        />
        <Button type="submit">Save</Button>
      </form>
    </Form>
    // #endregion
  );
}

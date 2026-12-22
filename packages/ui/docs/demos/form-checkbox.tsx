import { Button } from "@codefast/ui/button";
import { Checkbox } from "@codefast/ui/checkbox";
import { Form, FormControl, FormDescription, FormField, FormItem, FormLabel, FormMessage } from "@codefast/ui/form";
import { useForm } from "react-hook-form";

interface ConsentValues {
  terms: boolean;
}

export default function FormCheckbox() {
  const form = useForm<ConsentValues>({ defaultValues: { terms: false } });

  return (
    <Form {...form}>
      <form
        className="grid w-80 gap-4"
        noValidate
        onSubmit={(event) => {
          void form.handleSubmit(() => {
            form.reset();
          })(event);
        }}
      >
        <FormField
          control={form.control}
          name="terms"
          render={({ field }) => (
            <FormItem className="grid-cols-[auto_1fr] items-start gap-x-3 gap-y-1">
              <FormControl>
                <Checkbox
                  checked={field.value}
                  className="mt-0.5"
                  onBlur={field.onBlur}
                  onCheckedChange={(checked) => {
                    field.onChange(checked === true);
                  }}
                />
              </FormControl>
              <FormLabel>Accept the terms of service</FormLabel>
              <FormDescription className="col-start-2">You can read them at any time in Settings.</FormDescription>
              <FormMessage className="col-start-2" />
            </FormItem>
          )}
          rules={{ validate: (value) => value || "Accept the terms to continue." }}
        />
        <Button className="justify-self-start" type="submit">
          Continue
        </Button>
      </form>
    </Form>
  );
}

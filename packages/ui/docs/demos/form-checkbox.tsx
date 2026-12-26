import { Button } from "@codefast/ui/button";
import { Checkbox } from "@codefast/ui/checkbox";
import { Form, FormControl, FormDescription, FormField, FormItem, FormLabel, FormMessage } from "@codefast/ui/form";
import { useState } from "react";
import { useForm } from "react-hook-form";

interface ConsentValues {
  terms: boolean;
}

export default function FormCheckbox() {
  const [accepted, setAccepted] = useState(false);
  const form = useForm<ConsentValues>({ defaultValues: { terms: false } });

  return (
    <Form {...form}>
      <form
        className="grid w-80 gap-4"
        noValidate
        onSubmit={(event) => {
          setAccepted(false);
          void form.handleSubmit(({ terms }) => {
            setAccepted(terms);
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
                  ref={field.ref}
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
        <div className="flex flex-wrap items-center gap-3">
          <Button type="submit">Continue</Button>
          <output className="text-sm text-muted-foreground">{accepted ? "You accepted the terms." : null}</output>
        </div>
      </form>
    </Form>
  );
}

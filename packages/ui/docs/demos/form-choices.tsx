import { Button } from "@codefast/ui/button";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@codefast/ui/form";
import { Label } from "@codefast/ui/label";
import { RadioGroup, RadioGroupItem } from "@codefast/ui/radio-group";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@codefast/ui/select";
import { useState } from "react";
import { useForm } from "react-hook-form";

interface DeliveryValues {
  country: string;
  speed: string;
}

const COUNTRIES = ["France", "Germany", "Japan"];
const SPEEDS = ["Standard", "Express"];

export default function FormChoices() {
  const [sent, setSent] = useState<DeliveryValues>();
  const form = useForm<DeliveryValues>({ defaultValues: { country: "", speed: "" } });

  return (
    <Form {...form}>
      <form
        className="grid w-72 gap-4"
        noValidate
        onSubmit={(event) => {
          setSent(undefined);
          void form.handleSubmit((values) => {
            setSent(values);
          })(event);
        }}
      >
        <FormField
          control={form.control}
          name="country"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Country</FormLabel>
              <Select value={field.value} onValueChange={field.onChange}>
                <FormControl>
                  <SelectTrigger ref={field.ref} className="w-full" onBlur={field.onBlur}>
                    <SelectValue placeholder="Pick a country" />
                  </SelectTrigger>
                </FormControl>
                <SelectContent>
                  {COUNTRIES.map((country) => (
                    <SelectItem key={country} value={country}>
                      {country}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <FormMessage />
            </FormItem>
          )}
          rules={{ required: "Pick a country to deliver to." }}
        />
        <FormField
          control={form.control}
          name="speed"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Delivery</FormLabel>
              <FormControl>
                <RadioGroup value={field.value} onBlur={field.onBlur} onValueChange={field.onChange}>
                  {SPEEDS.map((speed, index) => (
                    <Label key={speed}>
                      <RadioGroupItem ref={index === 0 ? field.ref : undefined} value={speed} />
                      {speed}
                    </Label>
                  ))}
                </RadioGroup>
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
          rules={{ required: "Pick Standard or Express." }}
        />
        <div className="flex flex-wrap items-center gap-3">
          <Button type="submit">Continue</Button>
          <output className="text-sm text-muted-foreground">
            {sent === undefined ? null : `${sent.speed} delivery to ${sent.country}.`}
          </output>
        </div>
      </form>
    </Form>
  );
}

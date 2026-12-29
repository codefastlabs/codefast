import { Button } from "@codefast/ui/button";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@codefast/ui/form";
import { InputNumber, InputNumberField, InputNumberStepper } from "@codefast/ui/input-number";
import { useState } from "react";
import { useForm } from "react-hook-form";

interface BookingValues {
  seats?: number;
}

export default function InputNumberForm() {
  const [bookedSeats, setBookedSeats] = useState<number>();
  const form = useForm<BookingValues>();

  return (
    <Form {...form}>
      <form
        className="grid w-72 gap-4"
        noValidate
        onSubmit={(event) => {
          setBookedSeats(undefined);
          void form.handleSubmit(({ seats }) => {
            setBookedSeats(seats);
          })(event);
        }}
      >
        <FormField
          control={form.control}
          name="seats"
          render={({ field: { ref, ...field } }) => (
            <FormItem>
              <FormLabel>Seats</FormLabel>
              <FormControl>
                <InputNumber {...field} locale="en-US" max={8} min={1}>
                  <InputNumberField ref={ref} />
                  <InputNumberStepper />
                </InputNumber>
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
          rules={{ required: "Enter how many seats you need." }}
        />
        <div className="flex flex-wrap items-center gap-3">
          <Button type="submit">Book</Button>
          <output className="text-sm text-muted-foreground">
            {bookedSeats === undefined ? null : `Seats booked: ${String(bookedSeats)}.`}
          </output>
        </div>
      </form>
    </Form>
  );
}

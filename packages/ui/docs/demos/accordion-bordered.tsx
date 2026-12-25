import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@codefast/ui/accordion";

export default function AccordionBordered() {
  return (
    <Accordion className="w-80 rounded-lg border" collapsible defaultValue="cancel" type="single">
      <AccordionItem className="px-4" value="cancel">
        <AccordionTrigger>Can I cancel at any time?</AccordionTrigger>
        <AccordionContent>Yes. The plan stays active until the end of the month you paid for.</AccordionContent>
      </AccordionItem>
      <AccordionItem className="px-4" value="invoices">
        <AccordionTrigger>Where are my invoices?</AccordionTrigger>
        <AccordionContent>On the billing page, one PDF for each payment.</AccordionContent>
      </AccordionItem>
      <AccordionItem className="px-4" value="members">
        <AccordionTrigger>Can I add members later?</AccordionTrigger>
        <AccordionContent>Yes. You pay for them from the day they join.</AccordionContent>
      </AccordionItem>
    </Accordion>
  );
}

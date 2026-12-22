// #region usage
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@codefast/ui/accordion";
// #endregion

export default function AccordionDemo() {
  return (
    // #region usage
    <Accordion className="w-80" collapsible defaultValue="shipping" type="single">
      <AccordionItem value="shipping">
        <AccordionTrigger>How long does shipping take?</AccordionTrigger>
        <AccordionContent>Orders leave the warehouse within two working days.</AccordionContent>
      </AccordionItem>
      <AccordionItem value="returns">
        <AccordionTrigger>Can I return an item?</AccordionTrigger>
        <AccordionContent>Yes, within 30 days of delivery, in its original packaging.</AccordionContent>
      </AccordionItem>
      <AccordionItem value="support">
        <AccordionTrigger>How do I reach support?</AccordionTrigger>
        <AccordionContent>Write to support from your account page and we reply within a day.</AccordionContent>
      </AccordionItem>
    </Accordion>
    // #endregion
  );
}

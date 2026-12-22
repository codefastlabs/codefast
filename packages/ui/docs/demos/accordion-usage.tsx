// #region usage
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@codefast/ui/accordion";
// #endregion

export default function AccordionUsage() {
  return (
    // #region usage
    <Accordion collapsible type="single">
      <AccordionItem value="shipping">
        <AccordionTrigger>How long does shipping take?</AccordionTrigger>
        <AccordionContent>Orders leave the warehouse within two working days.</AccordionContent>
      </AccordionItem>
    </Accordion>
    // #endregion
  );
}

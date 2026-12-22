import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@codefast/ui/accordion";

export default function AccordionMultiple() {
  return (
    <Accordion className="w-80" defaultValue={["notifications", "privacy"]} type="multiple">
      <AccordionItem value="notifications">
        <AccordionTrigger>Notifications</AccordionTrigger>
        <AccordionContent>Choose which events send you an email and which only show in the app.</AccordionContent>
      </AccordionItem>
      <AccordionItem value="privacy">
        <AccordionTrigger>Privacy</AccordionTrigger>
        <AccordionContent>Decide who can see your profile and your activity.</AccordionContent>
      </AccordionItem>
      <AccordionItem disabled value="billing">
        <AccordionTrigger>Billing (owners only)</AccordionTrigger>
        <AccordionContent>Change the plan and the payment method.</AccordionContent>
      </AccordionItem>
    </Accordion>
  );
}

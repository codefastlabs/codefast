import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@codefast/ui/accordion";
import { Button } from "@codefast/ui/button";
import { useState } from "react";

const SECTIONS = [
  { content: "Your name, language and time zone.", title: "Profile", value: "profile" },
  { content: "Which events send you an email.", title: "Notifications", value: "notifications" },
  { content: "Your password and the devices signed in.", title: "Security", value: "security" },
];

export default function AccordionControlled() {
  const [open, setOpen] = useState(["profile"]);

  return (
    <div className="flex w-80 flex-col gap-2">
      <div className="flex gap-2">
        <Button size="sm" variant="outline" onClick={() => setOpen(SECTIONS.map((section) => section.value))}>
          Expand all
        </Button>
        <Button size="sm" variant="outline" onClick={() => setOpen([])}>
          Collapse all
        </Button>
      </div>
      <Accordion type="multiple" value={open} onValueChange={setOpen}>
        {SECTIONS.map((section) => (
          <AccordionItem key={section.value} value={section.value}>
            <AccordionTrigger>{section.title}</AccordionTrigger>
            <AccordionContent>{section.content}</AccordionContent>
          </AccordionItem>
        ))}
      </Accordion>
    </div>
  );
}

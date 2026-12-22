import { Button } from "@codefast/ui/button";
import { ArrowRightIcon } from "lucide-react";

export default function ButtonAsChild() {
  return (
    <Button asChild variant="outline">
      <a href="#pricing">
        See pricing
        <ArrowRightIcon className="rtl:rotate-180" data-icon="inline-end" />
      </a>
    </Button>
  );
}

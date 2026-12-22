import { Button } from "@codefast/ui/button";
import {
  Dialog,
  DialogBody,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@codefast/ui/dialog";

const SECTIONS = [
  ["Accounts", "You are responsible for the activity on your account and for keeping your password secret."],
  ["Content", "You keep the rights to what you upload. You give us the licence we need to store and show it to you."],
  ["Acceptable use", "Do not use the service to break the law, send spam or get around its limits."],
  ["Payment", "Paid plans renew each month until you cancel. Refunds follow the policy on the billing page."],
  ["Termination", "You can close your account at any time. We may suspend an account that breaks these terms."],
  ["Changes", "We tell you by email at least 30 days before a change to these terms takes effect."],
] as const;

export default function DialogScrollable() {
  return (
    <Dialog defaultOpen>
      <DialogTrigger asChild>
        <Button variant="outline">Read the terms</Button>
      </DialogTrigger>
      <DialogContent className="max-h-90">
        <DialogHeader>
          <DialogTitle>Terms of service</DialogTitle>
          <DialogDescription>Last updated 1 March 2026.</DialogDescription>
        </DialogHeader>
        <DialogBody className="flex flex-col gap-4">
          {SECTIONS.map(([title, text]) => (
            <section key={title}>
              <h3 className="font-medium">{title}</h3>
              <p className="text-muted-foreground">{text}</p>
            </section>
          ))}
        </DialogBody>
        <DialogFooter showCloseButton />
      </DialogContent>
    </Dialog>
  );
}

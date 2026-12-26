import { Alert, AlertDescription, AlertTitle } from "@codefast/ui/alert";
import { Button } from "@codefast/ui/button";
import { Empty, EmptyContent, EmptyDescription, EmptyHeader, EmptyTitle } from "@codefast/ui/empty";
import { Field, FieldError, FieldLabel } from "@codefast/ui/field";
import { Input } from "@codefast/ui/input";
import { Progress } from "@codefast/ui/progress";
import { toast, Toaster } from "@codefast/ui/sonner";
import { useId } from "react";
import type { ReactNode } from "react";

interface CaseProps {
  readonly caption: string;
  readonly children: ReactNode;
}

function Case({ caption, children }: CaseProps) {
  return (
    <figure className="flex min-w-0 flex-col gap-3">
      <figcaption className="text-sm text-muted-foreground">{caption}</figcaption>
      {children}
    </figure>
  );
}

export default function MessageKinds() {
  const id = useId();

  return (
    <>
      <Toaster />
      <div className="grid w-160 max-w-full gap-8 sm:grid-cols-2">
        <Case caption="It worked, and there is nothing to do">
          <Button
            className="self-start"
            variant="outline"
            onClick={() => {
              toast.success("Project archived", { action: { label: "Undo", onClick: () => undefined } });
            }}
          >
            Archive the project
          </Button>
        </Case>
        <Case caption="This part of the page does not work">
          <Alert variant="destructive">
            <AlertTitle>The invoices did not load</AlertTitle>
            <AlertDescription>The server does not answer. Try again in a minute.</AlertDescription>
          </Alert>
        </Case>
        <Case caption="One answer is wrong">
          <Field data-invalid>
            <FieldLabel htmlFor={id}>Project name</FieldLabel>
            <Input aria-describedby={`${id}-error`} aria-invalid defaultValue="Apollo" id={id} />
            <FieldError id={`${id}-error`}>There is already a project named Apollo.</FieldError>
          </Field>
        </Case>
        <Case caption="There is nothing here yet">
          <Empty className="border p-4">
            <EmptyHeader>
              <EmptyTitle>No projects</EmptyTitle>
              <EmptyDescription>A project holds the invoices of one customer.</EmptyDescription>
            </EmptyHeader>
            <EmptyContent>
              <Button size="sm">New project</Button>
            </EmptyContent>
          </Empty>
        </Case>
        <Case caption="It is still going on">
          <div className="flex flex-col gap-2 text-sm">
            <span id={`${id}-upload`}>Uploading 7 of 12 files</span>
            <Progress aria-labelledby={`${id}-upload`} max={12} value={7} />
          </div>
        </Case>
      </div>
    </>
  );
}

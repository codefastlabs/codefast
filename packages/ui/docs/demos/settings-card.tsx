import { Button } from "@codefast/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@codefast/ui/card";
import { Field, FieldContent, FieldDescription, FieldGroup, FieldLabel } from "@codefast/ui/field";
import { Input } from "@codefast/ui/input";
import { Switch } from "@codefast/ui/switch";
import { useId } from "react";

export default function SettingsCard() {
  const id = useId();

  return (
    <Card className="w-96 max-w-full">
      <CardHeader>
        <CardTitle>Workspace</CardTitle>
        <CardDescription>What your team sees, and what we send you.</CardDescription>
      </CardHeader>
      <CardContent>
        <FieldGroup>
          <Field>
            <FieldLabel htmlFor={`${id}-name`}>Name</FieldLabel>
            <Input defaultValue="Acme" id={`${id}-name`} />
          </Field>
          <Field orientation="horizontal">
            <FieldContent>
              <FieldLabel htmlFor={`${id}-digest`}>Weekly digest</FieldLabel>
              <FieldDescription id={`${id}-digest-description`}>One email, every Monday.</FieldDescription>
            </FieldContent>
            <Switch aria-describedby={`${id}-digest-description`} defaultChecked id={`${id}-digest`} />
          </Field>
        </FieldGroup>
      </CardContent>
      <CardFooter className="justify-end gap-2">
        <Button variant="outline">Cancel</Button>
        <Button>Save changes</Button>
      </CardFooter>
    </Card>
  );
}

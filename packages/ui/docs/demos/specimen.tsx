import { Badge } from "@codefast/ui/badge";
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@codefast/ui/breadcrumb";
import { Button } from "@codefast/ui/button";
import { Checkbox } from "@codefast/ui/checkbox";
import { Field, FieldDescription, FieldLabel } from "@codefast/ui/field";
import { Input } from "@codefast/ui/input";
import { Label } from "@codefast/ui/label";
import { Progress } from "@codefast/ui/progress";
import { Switch } from "@codefast/ui/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@codefast/ui/tabs";
import type { JSX, ReactNode } from "react";

function Cell({ children, path }: { readonly children: ReactNode; readonly path: string }): JSX.Element {
  return (
    <div className="-ms-px -mt-px flex min-w-0 flex-col gap-2 border-s border-t border-border p-4">
      <span className="font-mono text-xs text-muted-foreground">{path}</span>
      {children}
    </div>
  );
}

export default function Specimen(): JSX.Element {
  return (
    <div className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,240px),1fr))] overflow-hidden">
      <Cell path="@codefast/ui/button">
        <div className="flex flex-wrap gap-2">
          <Button>Save</Button>
          <Button variant="outline">Cancel</Button>
          <Button variant="ghost">Skip</Button>
        </div>
      </Cell>
      <Cell path="@codefast/ui/field">
        <Field>
          <FieldLabel htmlFor="specimen-email">Email</FieldLabel>
          <Input defaultValue="ada@example.com" id="specimen-email" type="email" />
          <FieldDescription>We only use it to sign you in.</FieldDescription>
        </Field>
      </Cell>
      <Cell path="@codefast/ui/switch">
        <div className="flex items-center justify-between gap-3">
          <Label htmlFor="specimen-previews">Preview deployments</Label>
          <Switch defaultChecked id="specimen-previews" />
        </div>
        <div className="flex items-center gap-2">
          <Checkbox defaultChecked id="specimen-digest" />
          <Label className="font-normal" htmlFor="specimen-digest">
            Email me a weekly digest
          </Label>
        </div>
      </Cell>
      <Cell path="@codefast/ui/badge">
        <div className="flex flex-wrap gap-1.5">
          <Badge>Live</Badge>
          <Badge variant="secondary">Draft</Badge>
          <Badge variant="outline">Beta</Badge>
        </div>
        <Breadcrumb>
          <BreadcrumbList>
            <BreadcrumbItem>
              <BreadcrumbLink href="#specimen">Projects</BreadcrumbLink>
            </BreadcrumbItem>
            <BreadcrumbSeparator />
            <BreadcrumbItem>
              <BreadcrumbPage>Settings</BreadcrumbPage>
            </BreadcrumbItem>
          </BreadcrumbList>
        </Breadcrumb>
      </Cell>
      <Cell path="@codefast/ui/tabs">
        <Tabs className="items-start" defaultValue="week">
          <TabsList aria-label="Range">
            <TabsTrigger value="day">Day</TabsTrigger>
            <TabsTrigger value="week">Week</TabsTrigger>
            <TabsTrigger value="month">Month</TabsTrigger>
          </TabsList>
          <TabsContent className="text-sm text-muted-foreground" value="day">
            3 deploys today
          </TabsContent>
          <TabsContent className="text-sm text-muted-foreground" value="week">
            12 deploys this week
          </TabsContent>
          <TabsContent className="text-sm text-muted-foreground" value="month">
            41 deploys this month
          </TabsContent>
        </Tabs>
      </Cell>
      <Cell path="@codefast/ui/progress">
        <div className="flex flex-col gap-1.5">
          <div className="flex justify-between text-sm">
            <span className="font-medium">Uploading</span>
            <span className="text-muted-foreground tabular-nums">64%</span>
          </div>
          <Progress aria-label="Uploading" value={64} />
        </div>
      </Cell>
    </div>
  );
}

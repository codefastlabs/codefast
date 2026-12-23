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
import packageJson from "@codefast/ui/package.json" with { type: "json" };
import { Progress } from "@codefast/ui/progress";
import { Switch } from "@codefast/ui/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@codefast/ui/tabs";
import type { JSX, ReactNode } from "react";

/**
 * The components the specimen shows, one cell each, which the home's specimen heading counts.
 */
export const shows = [
  "@codefast/ui/button",
  "@codefast/ui/field",
  "@codefast/ui/switch",
  "@codefast/ui/badge",
  "@codefast/ui/tabs",
  "@codefast/ui/progress",
] as const;

const [BUTTON, FIELD, SWITCH, BADGE, TABS, PROGRESS] = shows;

function Cell({ children, path }: { readonly children: ReactNode; readonly path: string }): JSX.Element {
  return (
    <div className="-ms-px -mt-px flex min-w-0 flex-col gap-2 border-s border-t border-border p-4">
      <span className="self-start font-mono text-xs text-muted-foreground" dir="ltr">
        {path}
      </span>
      {children}
    </div>
  );
}

export default function Specimen(): JSX.Element {
  return (
    <div className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,240px),1fr))] overflow-hidden">
      <Cell path={BUTTON}>
        <div className="flex flex-wrap gap-2">
          <Button className="max-md:min-h-11">Save</Button>
          <Button className="max-md:min-h-11" variant="outline">
            Cancel
          </Button>
          <Button className="max-md:min-h-11" variant="ghost">
            Skip
          </Button>
        </div>
      </Cell>
      <Cell path={FIELD}>
        <Field>
          <FieldLabel htmlFor="specimen-email">Email</FieldLabel>
          <Input className="max-md:min-h-11" defaultValue="ada@example.com" id="specimen-email" type="email" />
          <FieldDescription>We only use it to sign you in.</FieldDescription>
        </Field>
      </Cell>
      <Cell path={SWITCH}>
        <div className="flex items-center justify-between gap-3">
          <Label htmlFor="specimen-previews">Preview deployments</Label>
          <Switch defaultChecked id="specimen-previews" />
        </div>
        <Label className="flex cursor-pointer items-center gap-2 font-normal max-md:min-h-11">
          <Checkbox defaultChecked />
          Email me a weekly digest
        </Label>
      </Cell>
      <Cell path={BADGE}>
        <div className="flex flex-wrap gap-1.5">
          <Badge>Live</Badge>
          <Badge variant="secondary">Draft</Badge>
          <Badge variant="outline">v{packageJson.version}</Badge>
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
      <Cell path={TABS}>
        <Tabs className="items-start" defaultValue="week">
          <TabsList aria-label="Range" className="max-md:h-auto">
            <TabsTrigger className="max-md:min-h-11" value="day">
              Day
            </TabsTrigger>
            <TabsTrigger className="max-md:min-h-11" value="week">
              Week
            </TabsTrigger>
            <TabsTrigger className="max-md:min-h-11" value="month">
              Month
            </TabsTrigger>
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
      <Cell path={PROGRESS}>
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

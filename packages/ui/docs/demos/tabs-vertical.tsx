import { Tabs, TabsContent, TabsList, TabsTrigger } from "@codefast/ui/tabs";

export default function TabsVertical() {
  return (
    <Tabs className="w-96" defaultValue="general" orientation="vertical">
      <TabsList>
        <TabsTrigger value="general">General</TabsTrigger>
        <TabsTrigger value="members">Members</TabsTrigger>
        <TabsTrigger value="billing">Billing</TabsTrigger>
      </TabsList>
      <TabsContent className="rounded-lg border p-4" value="general">
        The project name and description.
      </TabsContent>
      <TabsContent className="rounded-lg border p-4" value="members">
        Who can see and edit the project.
      </TabsContent>
      <TabsContent className="rounded-lg border p-4" value="billing">
        The plan and the payment method.
      </TabsContent>
    </Tabs>
  );
}

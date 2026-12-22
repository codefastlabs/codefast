// #region usage
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@codefast/ui/tabs";
// #endregion

export default function TabsDemo() {
  return (
    // #region usage
    <Tabs className="w-80" defaultValue="overview">
      <TabsList>
        <TabsTrigger value="overview">Overview</TabsTrigger>
        <TabsTrigger value="activity">Activity</TabsTrigger>
        <TabsTrigger value="settings">Settings</TabsTrigger>
      </TabsList>
      <TabsContent className="rounded-lg border p-4" value="overview">
        Twelve open tasks, three due this week.
      </TabsContent>
      <TabsContent className="rounded-lg border p-4" value="activity">
        Ada closed two tasks an hour ago.
      </TabsContent>
      <TabsContent className="rounded-lg border p-4" value="settings">
        Notifications are on for this project.
      </TabsContent>
    </Tabs>
    // #endregion
  );
}

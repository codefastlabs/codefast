// #region usage
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@codefast/ui/tabs";
// #endregion

export default function TabsUsage() {
  return (
    // #region usage
    <Tabs defaultValue="overview">
      <TabsList>
        <TabsTrigger value="overview">Overview</TabsTrigger>
        <TabsTrigger value="activity">Activity</TabsTrigger>
      </TabsList>
      <TabsContent value="overview">Twelve open tasks, three due this week.</TabsContent>
      <TabsContent value="activity">Ada closed two tasks an hour ago.</TabsContent>
    </Tabs>
    // #endregion
  );
}

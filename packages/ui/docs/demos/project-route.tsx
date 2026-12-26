import { Tabs, TabsContent, TabsList, TabsTrigger } from "@codefast/ui/tabs";
import { createFileRoute } from "@tanstack/react-router";
import * as z from "zod";

const tabSchema = z.enum(["overview", "activity"]);

export const Route = createFileRoute("/project")({
  component: ProjectPage,
  // An address with no tab, or with one that does not exist, shows the first tab.
  validateSearch: z.object({ tab: tabSchema.optional().catch(undefined) }),
});

function ProjectPage() {
  const { tab = "overview" } = Route.useSearch();
  const navigate = Route.useNavigate();

  return (
    <Tabs
      value={tab}
      onValueChange={(value) => {
        void navigate({
          replace: true,
          resetScroll: false,
          search: { tab: tabSchema.parse(value) },
        });
      }}
    >
      <TabsList>
        <TabsTrigger value="overview">Overview</TabsTrigger>
        <TabsTrigger value="activity">Activity</TabsTrigger>
      </TabsList>
      <TabsContent value="overview">Twelve open tasks, three due this week.</TabsContent>
      <TabsContent value="activity">Ada closed two tasks an hour ago.</TabsContent>
    </Tabs>
  );
}

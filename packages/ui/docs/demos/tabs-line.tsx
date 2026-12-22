import { Tabs, TabsContent, TabsList, TabsTrigger } from "@codefast/ui/tabs";
import { CodeIcon, EyeIcon } from "lucide-react";

export default function TabsLine() {
  return (
    <Tabs className="w-80" defaultValue="preview">
      <TabsList variant="line">
        <TabsTrigger value="preview">
          <EyeIcon data-icon="inline-start" />
          Preview
        </TabsTrigger>
        <TabsTrigger value="code">
          <CodeIcon data-icon="inline-start" />
          Code
        </TabsTrigger>
        <TabsTrigger disabled value="tests">
          Tests
        </TabsTrigger>
      </TabsList>
      <TabsContent className="p-2" value="preview">
        The rendered component.
      </TabsContent>
      <TabsContent className="p-2" value="code">
        The source of the component.
      </TabsContent>
      <TabsContent className="p-2" value="tests">
        The test results.
      </TabsContent>
    </Tabs>
  );
}

import { Tabs, TabsContent, TabsList, TabsTrigger } from "@codefast/ui/tabs";

const SECTIONS = ["General", "Account", "Keyboard", "Appearance", "Language", "Privacy"];

export default function TabsScroll() {
  return (
    <Tabs className="w-60" defaultValue="General">
      <TabsList
        className="max-w-full scroll-px-8 scrollbar-none justify-start overflow-x-auto overflow-y-hidden"
        // Focus alone leaves a tab that is partly in view where it is.
        onFocus={({ target }) => {
          target.scrollIntoView({ block: "nearest", inline: "nearest" });
        }}
      >
        {SECTIONS.map((section) => (
          <TabsTrigger key={section} value={section}>
            {section}
          </TabsTrigger>
        ))}
      </TabsList>
      {SECTIONS.map((section) => (
        <TabsContent key={section} className="rounded-lg border p-4" value={section}>
          The {section.toLowerCase()} settings of this app.
        </TabsContent>
      ))}
    </Tabs>
  );
}

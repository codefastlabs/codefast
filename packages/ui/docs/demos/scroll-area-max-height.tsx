import { ScrollArea } from "@codefast/ui/scroll-area";

const LISTS = [
  { label: "Today", tasks: ["Reply to Ada", "Book the train"] },
  {
    label: "This week",
    tasks: [
      "Send the invoice",
      "Review the draft",
      "Call the printer",
      "Water the plants",
      "Renew the passport",
      "Plan the workshop",
      "Return the books",
    ],
  },
];

export default function ScrollAreaMaxHeight() {
  return (
    <div className="flex flex-wrap items-start gap-4">
      {LISTS.map(({ label, tasks }) => (
        <ScrollArea aria-label={label} className="max-h-40 w-44 rounded-md border" key={label} type="always">
          <ul className="flex flex-col gap-2 p-4 text-sm">
            {tasks.map((task) => (
              <li key={task}>{task}</li>
            ))}
          </ul>
        </ScrollArea>
      ))}
    </div>
  );
}

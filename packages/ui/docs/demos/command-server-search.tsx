import { Command, CommandEmpty, CommandInput, CommandItem, CommandList, CommandLoading } from "@codefast/ui/command";
import { useEffect, useState } from "react";

const PEOPLE = [
  { id: "u1", name: "Ana Silva", team: "Design" },
  { id: "u2", name: "Ben Okafor", team: "Sales" },
  { id: "u3", name: "Daniel Novak", team: "Support" },
  { id: "u4", name: "Elif Demir", team: "Design" },
  { id: "u5", name: "Hanna Berg", team: "Finance" },
  { id: "u6", name: "Mei Tanaka", team: "Support" },
];

/** Stands in for your server, which does the search and takes a moment to answer. */
async function searchPeople(query: string): Promise<typeof PEOPLE> {
  await new Promise((resolve) => {
    setTimeout(resolve, 500);
  });

  return PEOPLE.filter(({ name }) => name.toLowerCase().includes(query.toLowerCase()));
}

export default function CommandServerSearch() {
  const [query, setQuery] = useState("an");
  // `undefined` while the server is still at it.
  const [people, setPeople] = useState<typeof PEOPLE>();
  const [assignee, setAssignee] = useState("nobody yet");

  useEffect(() => {
    if (query === "") {
      return;
    }

    let isLate = false;

    void searchPeople(query).then((found) => {
      if (!isLate) {
        setPeople(found);
      }
    });

    return () => {
      isLate = true;
    };
  }, [query]);

  return (
    <div className="flex w-80 max-w-full flex-col gap-3 text-sm">
      <Command className="rounded-lg border" label="People" shouldFilter={false}>
        <CommandInput
          placeholder="Search people"
          value={query}
          onValueChange={(nextQuery) => {
            setQuery(nextQuery);
            setPeople(nextQuery === "" ? [] : undefined);
          }}
        />
        <CommandList className="h-40 p-1">
          {people ? (
            <>
              <CommandEmpty>{query === "" ? "Type a name." : `No one is called “${query}”.`}</CommandEmpty>
              {people.map(({ id, name, team }) => (
                <CommandItem
                  key={id}
                  value={id}
                  onSelect={() => {
                    setAssignee(name);
                  }}
                >
                  {name}
                  <span className="text-muted-foreground">{team}</span>
                </CommandItem>
              ))}
            </>
          ) : (
            <CommandLoading>Searching…</CommandLoading>
          )}
        </CommandList>
      </Command>
      <output className="text-muted-foreground">Assigned to {assignee}</output>
    </div>
  );
}

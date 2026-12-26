import { Button } from "@codefast/ui/button";
import { Empty, EmptyContent, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@codefast/ui/empty";
import { InputSearch } from "@codefast/ui/input-search";
import { SearchXIcon } from "lucide-react";
import { useRef, useState } from "react";

const PROJECTS = ["Brand guide", "Mobile app", "Website"] as const;

export default function EmptySearch() {
  const [query, setQuery] = useState("onboarding");
  const searchRef = useRef<HTMLInputElement>(null);
  const words = query.trim();
  const matches = PROJECTS.filter((name) => name.toLowerCase().includes(words.toLowerCase()));

  return (
    <div className="flex w-80 flex-col gap-4">
      <InputSearch
        ref={searchRef}
        aria-label="Search projects"
        placeholder="Search projects"
        value={query}
        onChange={(value) => {
          setQuery(value ?? "");
        }}
      />
      <p aria-live="polite" className="sr-only">
        {matches.length === 1 ? "1 project" : `${matches.length} projects`}
      </p>
      {matches.length === 0 ? (
        <Empty className="p-4">
          <EmptyHeader>
            <EmptyMedia variant="icon">
              <SearchXIcon />
            </EmptyMedia>
            <EmptyTitle>No project matches “{words}”</EmptyTitle>
            <EmptyDescription>Check the spelling, or search for one word of the name.</EmptyDescription>
          </EmptyHeader>
          <EmptyContent>
            <Button
              size="sm"
              variant="outline"
              onClick={() => {
                setQuery("");
                // The button goes with the empty state, so the focus goes to the field.
                searchRef.current?.focus();
              }}
            >
              Clear the search
            </Button>
          </EmptyContent>
        </Empty>
      ) : (
        <ul className="flex flex-col gap-1 text-sm">
          {matches.map((name) => (
            <li key={name}>{name}</li>
          ))}
        </ul>
      )}
    </div>
  );
}

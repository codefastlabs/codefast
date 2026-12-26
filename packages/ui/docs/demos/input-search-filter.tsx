import { InputSearch } from "@codefast/ui/input-search";
import { useState } from "react";

const FRAMEWORKS = ["Astro", "Next.js", "Nuxt", "Remix", "SvelteKit", "TanStack Start"] as const;

export default function InputSearchFilter() {
  const [query, setQuery] = useState("");
  const matches = FRAMEWORKS.filter((name) => name.toLowerCase().includes(query.trim().toLowerCase()));

  return (
    <div className="flex w-72 flex-col gap-3">
      <InputSearch
        aria-label="Filter frameworks"
        placeholder="Filter frameworks"
        value={query}
        onChange={(value) => {
          setQuery(value ?? "");
        }}
      />
      {matches.length === 0 ? (
        <p className="text-sm">No framework has “{query.trim()}” in its name.</p>
      ) : (
        <ul className="flex flex-col gap-1 text-sm">
          {matches.map((name) => (
            <li key={name}>{name}</li>
          ))}
        </ul>
      )}
      <p aria-live="polite" className="text-xs text-muted-foreground">
        {matches.length === 1 ? "1 result" : `${matches.length} results`}
      </p>
    </div>
  );
}

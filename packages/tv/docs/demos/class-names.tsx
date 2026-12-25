/**
 * A class string to read: it wraps between names, never inside one.
 */
export function ClassNames({ classes }: { readonly classes: string }) {
  return (
    <code className="flex flex-wrap gap-x-[0.6em] rounded-sm bg-muted px-1 py-0.5 font-mono text-xs text-muted-foreground">
      {classes.split(" ").map((name) => (
        <span className="whitespace-nowrap" key={name}>
          {name}
        </span>
      ))}
    </code>
  );
}

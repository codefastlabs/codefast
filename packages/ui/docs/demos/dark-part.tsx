import { Button } from "@codefast/ui/button";

export default function DarkPart() {
  return (
    <footer className="dark w-full max-w-md rounded-lg bg-background p-6 text-sm text-foreground scheme-dark">
      <div className="flex items-center justify-between gap-4">
        <p className="font-medium">Try it with your team</p>
        <Button>Start for free</Button>
      </div>
      <p className="mt-6 border-t pt-4 text-muted-foreground">Acme, made with care</p>
    </footer>
  );
}

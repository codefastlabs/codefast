import { Button } from "@codefast/ui/button";
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from "@codefast/ui/card";
import { cn } from "@codefast/ui/lib/utils";

interface SampleProps {
  readonly caption: string;
  /** Sets on this card alone what the mistake does to a whole page. */
  readonly className?: string;
}

function Sample({ caption, className }: SampleProps) {
  return (
    <figure className="flex min-w-0 flex-col gap-2">
      <Card className={cn("w-full", className)} size="sm">
        <CardHeader>
          <CardTitle>Weekly digest</CardTitle>
        </CardHeader>
        <CardContent>One email, every Monday.</CardContent>
        <CardFooter className="justify-end gap-2">
          <Button size="sm" variant="outline">
            Cancel
          </Button>
          <Button size="sm">Save</Button>
        </CardFooter>
      </Card>
      <figcaption className="text-sm text-muted-foreground">{caption}</figcaption>
    </figure>
  );
}

export default function BrokenStyles() {
  return (
    <div className="grid w-160 max-w-full gap-6 sm:grid-cols-2">
      <Sample caption="As it should look" />
      <Sample
        caption="Shapes, but no colors"
        className="[--background:initial] [--border:initial] [--card-foreground:initial] [--card:initial] [--color-border:initial] [--foreground:initial] [--input:initial] [--muted:initial] [--primary-foreground:initial] [--primary:initial]"
      />
      <Sample caption="One line stands out" className="[--color-border:currentColor]" />
      <Sample caption="The padding is gone" className="p-0! **:p-0!" />
    </div>
  );
}

import { Button } from "@codefast/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@codefast/ui/card";

const SIZES = ["default", "sm"] as const;

export default function CardSize() {
  return (
    <div className="flex flex-wrap items-start gap-4">
      {SIZES.map((size) => (
        <Card className="w-64" key={size} size={size}>
          <CardHeader>
            <CardTitle>Storage</CardTitle>
            <CardDescription>size="{size}"</CardDescription>
          </CardHeader>
          <CardContent>18 GB of 50 GB used.</CardContent>
          <CardFooter>
            <Button size="sm" variant="outline">
              Manage
            </Button>
          </CardFooter>
        </Card>
      ))}
    </div>
  );
}

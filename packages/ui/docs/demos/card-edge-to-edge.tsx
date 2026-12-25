import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@codefast/ui/card";

const MEMBERS = [
  ["Maya Khan", "Owner"],
  ["Leo Tran", "Editor"],
  ["Ines Costa", "Viewer"],
] as const;

export default function CardEdgeToEdge() {
  return (
    <Card className="w-80">
      <CardHeader>
        <CardTitle>Members</CardTitle>
        <CardDescription>Who can open this project.</CardDescription>
      </CardHeader>
      <CardContent>
        <ul className="-mx-(--card-spacing) -mb-(--card-spacing) divide-y border-t">
          {MEMBERS.map(([name, role]) => (
            <li className="flex justify-between gap-4 px-(--card-spacing) py-2.5" key={name}>
              {name}
              <span className="text-muted-foreground">{role}</span>
            </li>
          ))}
        </ul>
      </CardContent>
    </Card>
  );
}

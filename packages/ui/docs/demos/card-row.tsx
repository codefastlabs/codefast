import { Badge } from "@codefast/ui/badge";
import { Button } from "@codefast/ui/button";
import { Card, CardAction, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@codefast/ui/card";

const PLANS = [
  { features: ["One project", "Help from the community"], name: "Free", price: "€0 a month" },
  {
    features: ["Ten projects", "Help by email", "A domain of your own", "Usage reports"],
    isCurrent: true,
    name: "Team",
    price: "€12 a month",
  },
];

export default function CardRow() {
  return (
    <div className="grid w-full max-w-lg gap-4 sm:grid-cols-2">
      {PLANS.map(({ features, isCurrent = false, name, price }) => (
        <Card className={isCurrent ? "ring-2 ring-primary" : undefined} key={name}>
          <CardHeader>
            <CardTitle>{name}</CardTitle>
            <CardDescription>{price}</CardDescription>
            {isCurrent ? (
              <CardAction>
                <Badge>Your plan</Badge>
              </CardAction>
            ) : null}
          </CardHeader>
          <CardContent className="flex-1">
            <ul className="flex flex-col gap-1">
              {features.map((feature) => (
                <li key={feature}>{feature}</li>
              ))}
            </ul>
          </CardContent>
          <CardFooter>
            <Button className="w-full" variant="outline">
              {isCurrent ? "Manage" : "Switch"}
            </Button>
          </CardFooter>
        </Card>
      ))}
    </div>
  );
}

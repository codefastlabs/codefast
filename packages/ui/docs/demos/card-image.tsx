import { Button } from "@codefast/ui/button";
import { Card, CardDescription, CardFooter, CardHeader, CardTitle } from "@codefast/ui/card";

export default function CardImage() {
  return (
    <Card className="w-80">
      <img
        alt="Mountain ridges at dusk, with the sun low behind them"
        className="aspect-video w-full object-cover"
        src="/mountains.svg"
      />
      <CardHeader>
        <CardTitle>Evening ridge walk</CardTitle>
        <CardDescription>Saturday at 17:00, 8 km, back by nightfall.</CardDescription>
      </CardHeader>
      <CardFooter>
        <Button className="w-full">Join the walk</Button>
      </CardFooter>
    </Card>
  );
}

// #region usage
import { Button } from "@codefast/ui/button";
import { Card, CardAction, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@codefast/ui/card";
// #endregion

export default function CardDemo() {
  return (
    // #region usage
    <Card className="w-80">
      <CardHeader>
        <CardTitle>Team plan</CardTitle>
        <CardDescription>Billed monthly, per member.</CardDescription>
        <CardAction>
          <Button size="sm" variant="link">
            Compare
          </Button>
        </CardAction>
      </CardHeader>
      <CardContent>Shared projects, roles and an audit log for up to 50 members.</CardContent>
      <CardFooter>
        <Button className="w-full">Upgrade</Button>
      </CardFooter>
    </Card>
    // #endregion
  );
}

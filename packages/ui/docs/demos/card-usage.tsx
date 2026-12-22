// #region usage
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@codefast/ui/card";
// #endregion

export default function CardUsage() {
  return (
    // #region usage
    <Card>
      <CardHeader>
        <CardTitle>Team plan</CardTitle>
        <CardDescription>Billed monthly, per member.</CardDescription>
      </CardHeader>
      <CardContent>Shared projects and roles for up to 50 members.</CardContent>
    </Card>
    // #endregion
  );
}

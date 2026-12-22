// #region usage
import { Button } from "@codefast/ui/button";
import { ButtonGroup } from "@codefast/ui/button-group";
// #endregion

export default function ButtonGroupUsage() {
  return (
    // #region usage
    <ButtonGroup aria-label="Message actions">
      <Button variant="outline">Archive</Button>
      <Button variant="outline">Report</Button>
    </ButtonGroup>
    // #endregion
  );
}

// #region usage
import { Button } from "@codefast/ui/button";
import { ButtonGroup } from "@codefast/ui/button-group";
import { MoreHorizontalIcon } from "lucide-react";
// #endregion

export default function ButtonGroupDemo() {
  return (
    // #region usage
    <ButtonGroup aria-label="Message actions">
      <Button variant="outline">Archive</Button>
      <Button variant="outline">Report</Button>
      <Button variant="outline">Snooze</Button>
      <Button aria-label="More actions" size="icon" variant="outline">
        <MoreHorizontalIcon />
      </Button>
    </ButtonGroup>
    // #endregion
  );
}

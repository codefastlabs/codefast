// #region usage
import { Empty, EmptyDescription, EmptyHeader, EmptyTitle } from "@codefast/ui/empty";
// #endregion

export default function EmptyUsage() {
  return (
    // #region usage
    <Empty>
      <EmptyHeader>
        <EmptyTitle>No projects yet</EmptyTitle>
        <EmptyDescription>Create a project to start tracking your work.</EmptyDescription>
      </EmptyHeader>
    </Empty>
    // #endregion
  );
}

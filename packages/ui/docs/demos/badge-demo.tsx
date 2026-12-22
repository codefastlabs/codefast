// #region usage
import { Badge } from "@codefast/ui/badge";
// #endregion

export default function BadgeDemo() {
  return (
    // #region usage
    <div className="flex flex-wrap items-center justify-center gap-2">
      <Badge>Default</Badge>
      <Badge variant="secondary">Secondary</Badge>
      <Badge variant="outline">Outline</Badge>
      <Badge variant="destructive">Destructive</Badge>
      <Badge variant="ghost">Ghost</Badge>
      <Badge variant="link">Link</Badge>
    </div>
    // #endregion
  );
}

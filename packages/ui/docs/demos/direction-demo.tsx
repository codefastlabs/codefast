// #region usage
import { Button } from "@codefast/ui/button";
import { DirectionProvider, useDirection } from "@codefast/ui/direction";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
  DropdownMenuTrigger,
} from "@codefast/ui/dropdown-menu";
// #endregion

// #region usage
function CurrentDirection() {
  const direction = useDirection();

  return (
    <code className="font-mono text-xs text-muted-foreground" dir="ltr">
      useDirection() = {direction}
    </code>
  );
}
// #endregion

export default function DirectionDemo() {
  return (
    // #region usage
    <DirectionProvider dir="rtl">
      <div className="flex flex-col items-start gap-3" dir="rtl" lang="ar">
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="outline">ملف</Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent className="w-40">
            <DropdownMenuItem>جديد</DropdownMenuItem>
            <DropdownMenuSub>
              <DropdownMenuSubTrigger>مشاركة</DropdownMenuSubTrigger>
              <DropdownMenuSubContent>
                <DropdownMenuItem>نسخ الرابط</DropdownMenuItem>
                <DropdownMenuItem>بريد إلكتروني</DropdownMenuItem>
              </DropdownMenuSubContent>
            </DropdownMenuSub>
          </DropdownMenuContent>
        </DropdownMenu>
        <CurrentDirection />
      </div>
    </DirectionProvider>
    // #endregion
  );
}

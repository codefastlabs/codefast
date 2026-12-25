import { Button } from "@codefast/ui/button";
import { DirectionProvider } from "@codefast/ui/direction";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
  DropdownMenuTrigger,
} from "@codefast/ui/dropdown-menu";

export default function DirectionSubmenu() {
  return (
    <DirectionProvider dir="rtl">
      <div className="w-full max-w-72" dir="rtl" lang="ar">
        <DropdownMenu defaultOpen>
          <DropdownMenuTrigger asChild>
            <Button variant="outline">ملف</Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent className="w-40" lang="ar">
            <DropdownMenuItem>جديد</DropdownMenuItem>
            <DropdownMenuSub defaultOpen>
              <DropdownMenuSubTrigger>مشاركة</DropdownMenuSubTrigger>
              <DropdownMenuSubContent lang="ar">
                <DropdownMenuItem>نسخ الرابط</DropdownMenuItem>
                <DropdownMenuItem>بريد إلكتروني</DropdownMenuItem>
              </DropdownMenuSubContent>
            </DropdownMenuSub>
            <DropdownMenuItem>حذف</DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </DirectionProvider>
  );
}

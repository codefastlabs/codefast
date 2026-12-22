import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@codefast/ui/select";

export default function SelectDisabledRtl() {
  return (
    <div className="flex flex-wrap gap-8">
      <Select disabled>
        <SelectTrigger aria-label="Fruit, disabled" className="w-40">
          <SelectValue placeholder="Select a fruit" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="apple">Apple</SelectItem>
        </SelectContent>
      </Select>
      <div dir="rtl" lang="ar">
        <Select defaultOpen defaultValue="apple" dir="rtl">
          <SelectTrigger aria-label="فاكهة" className="w-40">
            <SelectValue placeholder="اختر فاكهة" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="apple">تفاح</SelectItem>
            <SelectItem value="banana">موز</SelectItem>
            <SelectItem disabled value="grapes">
              عنب
            </SelectItem>
          </SelectContent>
        </Select>
      </div>
    </div>
  );
}

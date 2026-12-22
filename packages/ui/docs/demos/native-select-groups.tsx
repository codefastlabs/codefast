import { NativeSelect, NativeSelectOptGroup, NativeSelectOption } from "@codefast/ui/native-select";

export default function NativeSelectGroups() {
  return (
    <NativeSelect aria-label="Department" defaultValue="design">
      <NativeSelectOptGroup label="Engineering">
        <NativeSelectOption value="frontend">Frontend</NativeSelectOption>
        <NativeSelectOption value="backend">Backend</NativeSelectOption>
        <NativeSelectOption value="platform">Platform</NativeSelectOption>
      </NativeSelectOptGroup>
      <NativeSelectOptGroup label="Product">
        <NativeSelectOption value="design">Design</NativeSelectOption>
        <NativeSelectOption value="research">Research</NativeSelectOption>
      </NativeSelectOptGroup>
    </NativeSelect>
  );
}

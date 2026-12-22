// #region usage
import { NativeSelect, NativeSelectOption } from "@codefast/ui/native-select";
// #endregion

export default function NativeSelectUsage() {
  return (
    // #region usage
    <NativeSelect aria-label="Status">
      <NativeSelectOption value="todo">Todo</NativeSelectOption>
      <NativeSelectOption value="done">Done</NativeSelectOption>
    </NativeSelect>
    // #endregion
  );
}

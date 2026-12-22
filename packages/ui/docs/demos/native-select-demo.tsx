// #region usage
import { NativeSelect, NativeSelectOption } from "@codefast/ui/native-select";
// #endregion

export default function NativeSelectDemo() {
  return (
    // #region usage
    <NativeSelect aria-label="Status" defaultValue="">
      <NativeSelectOption disabled value="">
        Select a status
      </NativeSelectOption>
      <NativeSelectOption value="todo">Todo</NativeSelectOption>
      <NativeSelectOption value="in-progress">In progress</NativeSelectOption>
      <NativeSelectOption value="done">Done</NativeSelectOption>
      <NativeSelectOption value="cancelled">Cancelled</NativeSelectOption>
    </NativeSelect>
    // #endregion
  );
}

// #region usage
import { Command, CommandEmpty, CommandInput, CommandItem, CommandList } from "@codefast/ui/command";
// #endregion

export default function CommandUsage() {
  return (
    // #region usage
    <Command label="Command menu">
      <CommandInput placeholder="Search..." />
      <CommandList>
        <CommandEmpty>No results found.</CommandEmpty>
        <CommandItem>Calendar</CommandItem>
        <CommandItem>Settings</CommandItem>
      </CommandList>
    </Command>
    // #endregion
  );
}

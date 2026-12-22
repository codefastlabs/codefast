// #region usage
import { Avatar, AvatarFallback, AvatarImage } from "@codefast/ui/avatar";
// #endregion

export default function AvatarUsage() {
  return (
    // #region usage
    <Avatar>
      <AvatarImage alt="Codefast" src="/favicon.svg" />
      <AvatarFallback>CF</AvatarFallback>
    </Avatar>
    // #endregion
  );
}

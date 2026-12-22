// #region usage
import { Avatar, AvatarFallback, AvatarGroup, AvatarGroupCount, AvatarImage } from "@codefast/ui/avatar";
// #endregion

export default function AvatarDemo() {
  return (
    // #region usage
    <div className="flex items-center gap-6">
      <Avatar>
        <AvatarImage alt="Codefast" src="/favicon.svg" />
        <AvatarFallback>CF</AvatarFallback>
      </Avatar>
      <Avatar>
        <AvatarFallback>MK</AvatarFallback>
      </Avatar>
      <AvatarGroup>
        <Avatar>
          <AvatarFallback>AL</AvatarFallback>
        </Avatar>
        <Avatar>
          <AvatarFallback>JR</AvatarFallback>
        </Avatar>
        <Avatar>
          <AvatarFallback>SN</AvatarFallback>
        </Avatar>
        <AvatarGroupCount>+4</AvatarGroupCount>
      </AvatarGroup>
    </div>
    // #endregion
  );
}

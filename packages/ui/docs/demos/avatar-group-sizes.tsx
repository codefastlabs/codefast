import { Avatar, AvatarFallback, AvatarGroup, AvatarGroupCount } from "@codefast/ui/avatar";

const SIZES = ["sm", "default", "lg"] as const;
const PEOPLE = ["AL", "JR", "SN"] as const;

export default function AvatarGroupSizes() {
  return (
    <div className="flex flex-col items-start gap-4">
      {SIZES.map((size) => (
        <AvatarGroup key={size}>
          {PEOPLE.map((initials) => (
            <Avatar key={initials} size={size}>
              <AvatarFallback>{initials}</AvatarFallback>
            </Avatar>
          ))}
          <AvatarGroupCount>+2</AvatarGroupCount>
        </AvatarGroup>
      ))}
    </div>
  );
}

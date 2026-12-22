import { Avatar, AvatarFallback } from "@codefast/ui/avatar";

const SIZES = ["sm", "default", "lg"] as const;

export default function AvatarSizes() {
  return (
    <div className="flex items-center gap-4">
      {SIZES.map((size) => (
        <Avatar key={size} size={size}>
          <AvatarFallback>MK</AvatarFallback>
        </Avatar>
      ))}
    </div>
  );
}

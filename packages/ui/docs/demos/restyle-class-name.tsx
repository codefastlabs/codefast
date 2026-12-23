import { Button } from "@codefast/ui/button";

export default function RestyleClassName() {
  return (
    <div className="flex flex-wrap items-center justify-center gap-3">
      <Button>Get started</Button>
      <Button className="rounded-full px-6">Get started</Button>
    </div>
  );
}

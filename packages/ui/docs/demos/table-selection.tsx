import { Checkbox } from "@codefast/ui/checkbox";
import { Table, TableBody, TableCaption, TableCell, TableHead, TableHeader, TableRow } from "@codefast/ui/table";
import { useState } from "react";

const MEMBERS = [
  { email: "ada@example.com", name: "Ada Lovelace", role: "Owner" },
  { email: "jamal@example.com", name: "Jamal Reid", role: "Editor" },
  { email: "sofia@example.com", name: "Sofia Novak", role: "Viewer" },
] as const;

export default function TableSelection() {
  const [selected, setSelected] = useState<ReadonlySet<string>>(() => new Set(["jamal@example.com"]));
  const allSelected = selected.size === MEMBERS.length;

  function toggle(email: string, checked: boolean) {
    setSelected((current) => {
      const next = new Set(current);

      if (checked) {
        next.add(email);
      } else {
        next.delete(email);
      }

      return next;
    });
  }

  return (
    <div className="w-96">
      <Table>
        <TableCaption className="sr-only">Members</TableCaption>
        <TableHeader>
          <TableRow>
            <TableHead className="w-8">
              <Checkbox
                aria-label="Select all members"
                checked={allSelected ? true : selected.size > 0 ? "indeterminate" : false}
                onCheckedChange={(checked) => {
                  setSelected(checked === true ? new Set(MEMBERS.map((member) => member.email)) : new Set());
                }}
              />
            </TableHead>
            <TableHead>Name</TableHead>
            <TableHead>Role</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {MEMBERS.map((member) => {
            const isSelected = selected.has(member.email);

            return (
              <TableRow key={member.email} data-selected={isSelected}>
                <TableCell>
                  <Checkbox
                    aria-label={`Select ${member.name}`}
                    checked={isSelected}
                    onCheckedChange={(checked) => {
                      toggle(member.email, checked === true);
                    }}
                  />
                </TableCell>
                <TableCell className="font-medium">{member.name}</TableCell>
                <TableCell>{member.role}</TableCell>
              </TableRow>
            );
          })}
        </TableBody>
      </Table>
    </div>
  );
}

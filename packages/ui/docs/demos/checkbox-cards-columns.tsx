import { CheckboxCards, CheckboxCardsItem } from "@codefast/ui/checkbox-cards";
import { CloudIcon, DatabaseIcon, ServerIcon } from "lucide-react";

const SERVICES = [
  { description: "Static sites and functions", icon: CloudIcon, label: "Hosting", value: "hosting" },
  { description: "Managed Postgres", icon: DatabaseIcon, label: "Database", value: "database" },
  { description: "Long-running workers", icon: ServerIcon, label: "Compute", value: "compute" },
] as const;

export default function CheckboxCardsColumns() {
  return (
    <CheckboxCards
      aria-label="Services"
      className="grid gap-2 sm:grid-cols-3"
      defaultValue={["hosting", "database"]}
      orientation="horizontal"
    >
      {SERVICES.map((service) => (
        <CheckboxCardsItem key={service.value} aria-label={service.label} value={service.value}>
          <div className="grid gap-1">
            <span className="flex items-center gap-1.5">
              <service.icon aria-hidden className="size-4 text-muted-foreground" />
              {service.label}
            </span>
            <span className="leading-snug font-normal text-muted-foreground">{service.description}</span>
          </div>
        </CheckboxCardsItem>
      ))}
    </CheckboxCards>
  );
}

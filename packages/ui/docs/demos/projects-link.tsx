import { Button } from "@codefast/ui/button";
import { Link } from "@tanstack/react-router";
import { ArrowRightIcon } from "lucide-react";

export function ProjectsLink() {
  return (
    <Button asChild variant="outline">
      <Link to="/projects">
        All projects
        <ArrowRightIcon className="rtl:rotate-180" data-icon="inline-end" />
      </Link>
    </Button>
  );
}

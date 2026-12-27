import { DemoFramePage } from "@internal/docs-shell/pages/demo-frame-page";
import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/demo-frame")({
  component: DemoFramePage,
  head: () => ({ meta: [{ content: "noindex", name: "robots" }] }),
});

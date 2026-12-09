import { reissuePreferenceCookies } from "@internal/docs-shell/preferences-route";
import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/api/preferences")({
  server: {
    handlers: {
      POST: ({ request }) => reissuePreferenceCookies(request),
    },
  },
});

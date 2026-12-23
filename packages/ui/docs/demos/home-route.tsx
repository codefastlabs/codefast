import { createFileRoute } from "@tanstack/react-router";

import SettingsCard from "./settings-card";

// #region route
export const Route = createFileRoute("/")({ component: Home });

function Home() {
  return (
    <main className="flex min-h-svh items-center justify-center p-6">
      <SettingsCard />
    </main>
  );
}
// #endregion

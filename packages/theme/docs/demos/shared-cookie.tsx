import type { AppearanceStorage } from "@codefast/theme";
import { AppearanceProvider, AppearanceScript } from "@codefast/theme";
import type { ReactNode } from "react";

// #region storage
export const appearanceStorage: AppearanceStorage = {
  type: "cookie",
  name: "ui-appearance",
  domain: "example.com",
  maxAgeDays: 400,
};
// #endregion

export function Document({ children }: { readonly children: ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      {/* The two must read the same storage: the script before paint, the provider after it. */}
      <head>
        <AppearanceScript storage={appearanceStorage} />
      </head>
      <body>
        <AppearanceProvider storage={appearanceStorage}>{children}</AppearanceProvider>
      </body>
    </html>
  );
}

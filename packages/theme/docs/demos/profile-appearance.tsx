import type { Appearance } from "@codefast/theme";
import { AppearanceProvider } from "@codefast/theme";
import type { ReactNode } from "react";

import { saveAppearance } from "./save-appearance";

export function ProfileAppearance({ children, saved }: { readonly children: ReactNode; readonly saved: Appearance }) {
  return (
    <AppearanceProvider
      appearance={saved}
      persistAppearance={saveAppearance}
      onPersistError={(error, attempted) => {
        console.error(`Could not save "${attempted}"`, error);
      }}
    >
      {children}
    </AppearanceProvider>
  );
}

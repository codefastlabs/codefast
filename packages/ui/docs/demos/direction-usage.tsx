// #region usage
import { DirectionProvider } from "@codefast/ui/direction";
// #endregion
import type { ReactNode } from "react";

export default function DirectionUsage({ children }: { readonly children: ReactNode }) {
  return (
    // #region usage
    <DirectionProvider dir="rtl">
      <div dir="rtl" lang="ar">
        {children}
      </div>
    </DirectionProvider>
    // #endregion
  );
}

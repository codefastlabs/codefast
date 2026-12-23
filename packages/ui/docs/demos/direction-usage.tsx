// #region usage
import { DirectionProvider } from "@codefast/ui/direction";
// #endregion
import type { ReactNode } from "react";

export default function DirectionUsage({ children }: { readonly children: ReactNode }) {
  return (
    // #region usage
    <html dir="rtl" lang="ar">
      <body>
        <DirectionProvider dir="rtl">{children}</DirectionProvider>
      </body>
    </html>
    // #endregion
  );
}

// #region document
import { DirectionProvider } from "@codefast/ui/direction";
// #endregion
import { createRootRoute, HeadContent, Scripts } from "@tanstack/react-router";
// #region document
import type { ReactNode } from "react";
// #endregion

export const Route = createRootRoute({ shellComponent: RootDocument });

// #region document
function RootDocument({ children }: { readonly children: ReactNode }) {
  return (
    <html dir="rtl" lang="ar">
      <head>
        <HeadContent />
      </head>
      <body>
        <DirectionProvider dir="rtl">{children}</DirectionProvider>
        <Scripts />
      </body>
    </html>
  );
}
// #endregion

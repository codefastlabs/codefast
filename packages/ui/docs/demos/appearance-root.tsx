// #region document
import { AppearanceProvider, AppearanceScript, DEFAULT_APPEARANCE, DEFAULT_COLOR_SCHEME } from "@codefast/theme";
// #endregion
import { createRootRoute, HeadContent, Scripts } from "@tanstack/react-router";
// #region document
import type { ReactNode } from "react";
// #endregion

export const Route = createRootRoute({ shellComponent: RootDocument });

// #region document
function RootDocument({ children }: { readonly children: ReactNode }) {
  return (
    <html
      lang="en"
      className={DEFAULT_COLOR_SCHEME}
      style={{ colorScheme: "light dark" }}
      data-appearance={DEFAULT_APPEARANCE}
      suppressHydrationWarning
    >
      <head>
        <AppearanceScript />
        <HeadContent />
      </head>
      <body>
        <AppearanceProvider>{children}</AppearanceProvider>
        <Scripts />
      </body>
    </html>
  );
}
// #endregion

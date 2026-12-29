/**
 * Codefast monorepo tooling — each section configures the `codefast` commands of the same name.
 *
 * @type {import("./packages/cli/dist/index.js").CodefastConfig}
 */
const config = {
  exports: {
    "@codefast/ui": {
      strip: "./components/",
      // The message-scroller hooks and lib are the primitive's internals; its public types ship from the primitive.
      exclude: [
        "./hooks/use-message-scroller-commands",
        "./hooks/use-message-scroller-controller",
        "./hooks/use-message-scroller-refs",
        "./lib/message-scroller/*",
        // Shared by the parts that a fieldset can take out of use.
        "./hooks/use-fieldset-disabled",
        // Shared by the fields that keep a value of their own.
        "./hooks/use-form-reset",
        // Shared by the parts that hold a field and something beside it.
        "./hooks/use-press-beside",
        // Shared by the radio group and the radio cards.
        "./hooks/use-radio-navigation",
        // Shared by the parts that open a layer.
        "./lib/after-mount",
        // Shared by the dialogs, and by the popover they can be opened from.
        "./lib/focus-return",
        // Shared by the parts that move the focus, also in a frame.
        "./lib/focusable",
        // Shared by the media query hook and the parts whose motion a script drives.
        "./lib/media-query",
        // The input number primitive's own.
        "./hooks/use-form-value",
        "./lib/number-reader",
        "./lib/number-text",
        "./lib/wheel-reader",
        // Shared by the parts that a trigger or a label names.
        "./lib/own-ids",
        // Shared by the menus, the select and the command, whose highlight follows the mouse and the keys.
        "./lib/resting-mouse",
        // The input group's own.
        "./lib/focus-control-on-press",
        // The navigation menu's own.
        "./lib/focus-on-press",
        "./lib/panel-in-page",
        // Shared by the menus that a button opens.
        "./lib/open-on-tap",
        // Shared by the progress circle and its primitive.
        "./lib/percentage",
        // The collapsible's own.
        "./lib/collapsible-parts",
        // The popover's own.
        "./lib/popover-parts",
        // Shared by the parts that draw a popup's arrow.
        "./lib/popup-arrow",
        // Shared by the controls that give a form a hidden twin.
        "./lib/twin-in-step",
        // Shared by the controls that Radix puts back when their form is reset.
        "./lib/held-value",
        // The slider's own.
        "./lib/slider-thumb",
        // Shared by the controls that send their form with Enter.
        "./lib/send-form-on-enter",
        // The tabs' own.
        "./lib/tabs-in-view",
      ],
      exports: {
        "./css/*": "./src/css/*",
      },
    },
    "@codefast/tv": {
      preserve: true,
    },
    // Generate exports from dist/ like every other library package; the css directory is a
    // raw source passthrough (no build output), so it needs an explicit mapping.
    "@codefast/tracking": {
      exports: {
        "./css/*": "./src/css/*",
      },
    },
    // A docs package lists by hand what a site or another package imports, and Knip names an entry that nobody uses. The
    // command only completes an entry: `"./x": {}` is enough for `src/x.ts`. Two kinds point past `dist/`: `./client`, the
    // ambient types beside it, and the shell's `./styles.css`, from which Tailwind scans the shell's `src`.
    "@internal/docs-api": { preserve: true },
    "@internal/docs-capture": { preserve: true },
    "@internal/docs-content": { preserve: true },
    "@internal/docs-shell": { preserve: true },
    "@internal/site-check": false,
    "@apps/*": false,
    "@codefast/cli": false,
    "@benchmark/tv": false,
    "@codefast/typescript-config": false,
  },

  audit: {
    // The house import policy: React members by name, and Zod as a namespace everywhere, so a named `z` never
    // pins Zod's full locale set into a package that ships bundled.
    imports: {
      rules: [
        {
          module: "react",
          ban: ["namespace", "default"],
          umdGlobal: "React",
          message: 'import React members by name from "react"',
        },
        {
          module: "zod",
          ban: ["named:z"],
          message:
            'import Zod as a namespace: import * as z from "zod" (repo house form; a named import { z } pins Zod\'s ' +
            "full locale set into any bundle that reaches it)",
        },
      ],
    },
    // A layer is a family under `src/`: a directory, or a lone module sitting flat. Bottom to top; a
    // value import may point down or sideways, never up. `di` explains its order in ARCHITECTURE.md, the shell in
    // DECISIONS.md.
    layers: {
      packages: {
        "@codefast/di": {
          layers: [
            ["core", "errors.ts", "injection"],
            ["metadata"],
            ["ambient-container.ts", "lifecycle", "decorators"],
            ["resolution"],
            ["introspection"],
            ["container"],
            ["index.ts"],
          ],
        },
        "@internal/docs-shell": {
          layers: [
            ["lib"],
            ["messages"],
            ["site"],
            ["search"],
            ["data"],
            ["privacy"],
            ["parts"],
            ["tags"],
            ["frame"],
            ["pages"],
            ["routes"],
            ["node"],
          ],
        },
      },
    },
    docs: {
      rootClaudeMdMaxLines: 150,
      nestedClaudeMdMaxLines: 40,
    },
    tailwindRtl: {
      target: "packages/ui/src",
      // Drawer: vaul's direction is a physical side, already mirrored for right-to-left layouts,
      // so the classes behind it stay physical; the detector knows only the `data-side` variants.
      allowlist: [
        "packages/ui/src/components/drawer.tsx:data-[vaul-drawer-direction=left]:left-0",
        "packages/ui/src/components/drawer.tsx:data-[vaul-drawer-direction=left]:rounded-r-xl",
        "packages/ui/src/components/drawer.tsx:data-[vaul-drawer-direction=left]:border-r",
        "packages/ui/src/components/drawer.tsx:data-[vaul-drawer-direction=right]:right-0",
        "packages/ui/src/components/drawer.tsx:data-[vaul-drawer-direction=right]:rounded-l-xl",
        "packages/ui/src/components/drawer.tsx:data-[vaul-drawer-direction=right]:border-l",
        "packages/ui/src/components/drawer.tsx:data-[vaul-drawer-direction=left]:border-l-[calc(var(--snap-point-height)*-1)]",
        "packages/ui/src/components/drawer.tsx:data-[vaul-drawer-direction=left]:border-l-transparent",
        "packages/ui/src/components/drawer.tsx:data-[vaul-drawer-direction=right]:border-r-(length:--snap-point-height)",
        "packages/ui/src/components/drawer.tsx:data-[vaul-drawer-direction=right]:border-r-transparent",
      ],
    },
  },

  // Keyed by package name or glob, like `exports`: the apps ship no API to stamp, and neither do the JSON presets, whose
  // package has no `src` and would have its docs samples stamped instead.
  since: {
    "@apps/*": false,
    "@codefast/typescript-config": false,
  },
};

export default config;

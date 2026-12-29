# @codefast/ui

Accessible React components on [Radix UI](https://www.radix-ui.com/) and Tailwind CSS 4, imported one by one and themed
in plain CSS.

[![npm version](https://img.shields.io/npm/v/@codefast/ui)](https://www.npmjs.com/package/@codefast/ui)
[![license](https://img.shields.io/npm/l/@codefast/ui)](./LICENSE)

**Documentation:** [ui.codefastlabs.com](https://ui.codefastlabs.com) —
[your first screen](https://ui.codefastlabs.com/guides/tutorials/build-your-first-screen),
[guides](https://ui.codefastlabs.com/guides) and
[every component, live, with its source](https://ui.codefastlabs.com/components).

![A settings card with a text field, a switch and two buttons, in light on the left and in dark on the right](./docs/settings-card.png)

These are the parts of a product's screens, drawn as one set: buttons and forms, menus and dialogs, tables and charts, a
sidebar, a chat.

- **Accessible from the start.** Roles, keys and focus come from Radix UI, and every control shows where the keyboard
  is. A guide says
  [what is left to you](https://ui.codefastlabs.com/guides/explanation/what-accessibility-leaves-to-you).
- **Themed in one place.** Colors, corners and fonts are CSS custom properties. Pick one of the palettes in the package
  or write your own. Each has its dark colors, and one class on `<html>` turns them on.
- **One import path each.** `@codefast/ui/button` brings the button, its types and what it needs, and nothing else. The
  hooks, variant functions and primitives behind the components have paths of their own.
- **Restyled, not copied.** Your classes win over a component's own. You change one without taking its code into your
  project, so its fixes still arrive with an update.

It is not for every project. The styles are written for Tailwind CSS 4, and your own build compiles them, so without
Tailwind there are none.

## Installation

```bash
pnpm add @codefast/ui @codefast/theme
# npm install @codefast/ui @codefast/theme
```

You need React 19.2 or later and Tailwind CSS 4, which
[the tutorial](https://ui.codefastlabs.com/guides/tutorials/build-your-first-screen) sets up. `@codefast/theme` is a
peer, because the toasts ask it for light or dark. The package runs in [current browsers](../../SUPPORT.md#browsers) and
on Node.js 26 or later, and its types need TypeScript 7 or later.

## Quick start

Import Tailwind, a palette and the preset in your stylesheet, in this order:

```css
@import "tailwindcss";
@import "@codefast/ui/css/themes/sky.css";
@import "@codefast/ui/css/preset.css";
```

Then put a screen together:

```tsx
import { Button } from "@codefast/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@codefast/ui/card";
import { Field, FieldContent, FieldDescription, FieldGroup, FieldLabel } from "@codefast/ui/field";
import { Input } from "@codefast/ui/input";
import { Switch } from "@codefast/ui/switch";
import { useId } from "react";

export default function SettingsCard() {
  const id = useId();

  return (
    <Card className="w-96 max-w-full">
      <CardHeader>
        <CardTitle>Workspace</CardTitle>
        <CardDescription>What your team sees, and what we send you.</CardDescription>
      </CardHeader>
      <CardContent>
        <FieldGroup>
          <Field>
            <FieldLabel htmlFor={`${id}-name`}>Name</FieldLabel>
            <Input defaultValue="Acme" id={`${id}-name`} />
          </Field>
          <Field orientation="horizontal">
            <FieldContent>
              <FieldLabel htmlFor={`${id}-digest`}>Weekly digest</FieldLabel>
              <FieldDescription id={`${id}-digest-description`}>One email, every Monday.</FieldDescription>
            </FieldContent>
            <Switch aria-describedby={`${id}-digest-description`} defaultChecked id={`${id}-digest`} />
          </Field>
        </FieldGroup>
      </CardContent>
      <CardFooter className="justify-end gap-2">
        <Button variant="outline">Cancel</Button>
        <Button>Save changes</Button>
      </CardFooter>
    </Card>
  );
}
```

That is the card in the picture. With the class `dark` on `<html>` it looks like the half on the right.

## Guides

- [Build your first screen](https://ui.codefastlabs.com/guides/tutorials/build-your-first-screen), from an empty project
- [Make it look like your product](https://ui.codefastlabs.com/guides/how-to/make-it-look-like-your-product), or
  [restyle one component](https://ui.codefastlabs.com/guides/how-to/restyle-one-component)
- [Add light and dark mode](https://ui.codefastlabs.com/guides/how-to/add-light-and-dark-mode)
- [Build a form that validates](https://ui.codefastlabs.com/guides/how-to/build-a-form-that-validates), or
  [a data table](https://ui.codefastlabs.com/guides/how-to/build-a-data-table)
- [Lay out an app with a sidebar](https://ui.codefastlabs.com/guides/how-to/lay-out-an-app-with-a-sidebar), with
  [your router's links](https://ui.codefastlabs.com/guides/how-to/use-your-routers-links)
- [Move from shadcn/ui](https://ui.codefastlabs.com/guides/how-to/move-from-shadcn-ui), one component at a time
- [Find out why the styles are missing](https://ui.codefastlabs.com/guides/how-to/find-out-why-the-styles-are-missing)

A coding agent can start from [`llms.txt`](https://ui.codefastlabs.com/llms.txt), which lists every guide as Markdown.

## Versions

While the package is on `0.x`, breaking changes ship as minor versions. The default caret range stays inside the minor
you install, so none arrives unasked; read the [changelog](./CHANGELOG.md) before you move to the next.

## Behind the package

- [Decisions](./DECISIONS.md): why the package exists, and why its parts behave as they do
- [Contributing](../../CONTRIBUTING.md): how to set up the repository, test and propose a change

## License

[MIT](./LICENSE)

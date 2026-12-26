---
"@codefast/ui": patch
---

A menu, a panel and a `SelectGroup` keep their name when what names them has an `id` of your own, also through
`asChild`, and a tab points at a panel that has one. This holds for `Tabs`, `Accordion`, `NavigationMenu` and all menus.

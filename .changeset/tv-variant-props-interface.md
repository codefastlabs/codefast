---
"@codefast/tv": patch
---

`interface Props extends ComponentProps<"button">, VariantProps<typeof button>` compiles when a variant shares a name
and a type with one of the element's props, such as `disabled`, as it does with `tailwind-variants`.

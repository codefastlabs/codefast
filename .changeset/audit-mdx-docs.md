---
"@codefast/cli": minor
---

`audit:docs`, `audit:links` and `audit:di-display-names` read `.mdx` files as well as `.md`, so a project that keeps MDX
can get new findings. A link that starts with `/` in an MDX file is left to the site's build. To keep a line past
`audit:docs`, write `{/* codefast-allow-docs: <reason> */}` above it.

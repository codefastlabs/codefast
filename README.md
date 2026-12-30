<p align="center">
  <a href="https://codefastlabs.com"><img src="apps/hub/public/brand/readme-banner.png" alt="Codefast Labs: open-source TypeScript packages for React 19 products, published under @codefast" width="960"></a>
</p>

<p align="center">
  <a href="https://codefastlabs.com"><strong>codefastlabs.com</strong></a>
</p>

<p align="center">
  <a href="https://github.com/codefastlabs/codefast/actions/workflows/release.yml"><img src="https://github.com/codefastlabs/codefast/actions/workflows/release.yml/badge.svg?branch=main" alt="Release"></a>
  <a href="https://codecov.io/gh/codefastlabs/codefast"><img src="https://img.shields.io/codecov/c/github/codefastlabs/codefast" alt="Test coverage"></a>
  <a href="https://github.com/codefastlabs/codefast/blob/main/LICENSE"><img src="https://img.shields.io/github/license/codefastlabs/codefast" alt="License"></a>
</p>

Dependency injection, React components and the variant engine under them, dark mode, analytics that wait for consent,
and what a TypeScript package needs before you publish it. Install only what you need: each package has a site of its
own, with guides, examples to copy and a reference.

## Packages

| Package                                                     | Documentation                                                                    | What it is                                                                                                             |
| ----------------------------------------------------------- | -------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------- |
| [`@codefast/di`](packages/di)                               | [di.codefastlabs.com](https://di.codefastlabs.com)                               | Type-safe, zero-dependency dependency injection for TypeScript, on standard decorators — the flagship                  |
| [`@codefast/di-testing`](packages/di-testing)               | [di-testing.codefastlabs.com](https://di-testing.codefastlabs.com)               | Auto-mocking for `@codefast/di`: unit-test a class with every collaborator mocked, or keep the ones you choose real    |
| [`@codefast/ui`](packages/ui)                               | [ui.codefastlabs.com](https://ui.codefastlabs.com)                               | Accessible React components on Radix UI and Tailwind CSS 4, imported one by one and themed in plain CSS                |
| [`@codefast/tv`](packages/tv)                               | [tv.codefastlabs.com](https://tv.codefastlabs.com)                               | Typed variant styling for Tailwind CSS: a faster drop-in replacement for `tailwind-variants`                           |
| [`@codefast/theme`](packages/theme)                         | [theme.codefastlabs.com](https://theme.codefastlabs.com)                         | Dark mode for React 19: light, dark or automatic, with no flash on load and in sync across tabs                        |
| [`@codefast/tracking`](packages/tracking)                   | [tracking.codefastlabs.com](https://tracking.codefastlabs.com)                   | Typed analytics events for TanStack Start that are sent only when the visitor's consent allows                         |
| [`@codefast/cli`](packages/cli)                             | [cli.codefastlabs.com](https://cli.codefastlabs.com)                             | CLI for TypeScript packages: generates `exports`, slims the tarball at publish, stamps `@since` and audits conventions |
| [`@codefast/typescript-config`](packages/typescript-config) | [typescript-config.codefastlabs.com](https://typescript-config.codefastlabs.com) | Strict, bundler-first tsconfig presets for libraries, React and Next.js                                                |

The specification, the decisions and the architecture notes of a package are here, in its folder.

## Versions

Every package is on `0.x` and has a version track of its own, so a release of one leaves the others where they are. They
share one compiler, one Node.js floor and one set of conventions ([support policy](SUPPORT.md)).

While a package is on `0.x`, breaking changes ship as minor versions. The default caret range stays inside the minor you
install, so none arrives unasked; read the [release notes](https://github.com/codefastlabs/codefast/releases) before you
move to the next. [What `di` and `ui` need before 1.0](SUPPORT.md#before-10) is written down. The sites follow `main`,
so a page can describe a change before the release that ships it.

## Who uses the packages

- [codefastlabs.com](https://codefastlabs.com) and the docs sites of the packages, which are our own: `ui`, `theme` and
  `tracking`

Do you use one too? [Say so in this discussion](https://github.com/orgs/codefastlabs/discussions/1828), and with your
yes it is named here.

## Contributing

[CONTRIBUTING.md](CONTRIBUTING.md) has the setup, the commands and what CI checks. Read it before your first change,
because the toolchain is not the usual one. The [Code of Conduct](CODE_OF_CONDUCT.md) applies to everyone who takes
part.

If a name is confusing, a prop feels awkward or a component is missing,
[start a discussion](https://github.com/codefastlabs/codefast/discussions). For a bug, use an
[issue template](https://github.com/codefastlabs/codefast/issues/new/choose), and report a vulnerability
[privately](SECURITY.md).

The packages are free, and one person maintains them. [A sponsorship](https://github.com/sponsors/codefastlabs) buys
time for the work.

## License

[MIT](LICENSE)

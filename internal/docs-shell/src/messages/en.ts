import { rich } from "#messages/rich";
import type { BuildMessages, Messages } from "#messages/table";

function plural(count: number, one: string, many: string): string {
  return `${String(count)} ${count === 1 ? one : many}`;
}

/**
 * The shell's words in English.
 *
 * @since 0.0.4
 */
export const en: Messages = {
  language: "en",

  all: "All",
  and: " and ",
  countWord: (count) =>
    ["zero", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten"][count] ?? String(count),
  day: (day, short = false) =>
    new Intl.DateTimeFormat("en-GB", {
      day: "numeric",
      month: short ? "short" : "long",
      timeZone: "UTC",
      year: "numeric",
    }).format(new Date(`${day}T00:00:00Z`)),
  externalLink: "(opens another site)",

  actions: {
    chatgpt: "Open in ChatGPT",
    claude: "Open in Claude",
    copied: "Copied",
    copiedStatus: "Page copied as Markdown",
    copy: "Copy page",
    failed: "Copy failed",
    failedStatus: "Copying the page failed",
    llms: "This site for AI tools",
    markdown: "View as Markdown",
    more: "More page actions",
    prompt: (markdownUrl) => `Read ${markdownUrl} so I can ask questions about it.`,
  },

  anatomy: {
    parts: "Parts",
    renders: "It renders for you",
    write: "You write",
  },

  appearance: {
    current: (name) => `Appearance: ${name}`,
    names: { automatic: "Automatic", dark: "Dark", light: "Light" },
    saving: "Saving appearance",
    title: "Appearance",
  },

  baseline: {
    andUp: (version) => `${version} and up`,
    license: { label: "License", note: "Every package, with its own copy of the license." },
    node: {
      highest: "The highest that any package asks for.",
      same: "The same for every package.",
    },
    react: {
      every: "For every package.",
      lower: (names, version) => `; ${names} from ${version}`,
      some: (names, lower) => `For ${names}${lower}. The rest need no React.`,
    },
    typescript: "The compiler the packages are built and checked with.",
    versions: {
      label: "Versions",
      stable: "Each package versions on its own.",
      zero: "A minor may break; each package versions on its own.",
    },
  },

  brand: {
    dark: "Dark",
    download: (file, picture) => `Download ${file}: ${picture}`,
    light: "Light",
    names: {
      avoid: "Not",
      caption: "Each name, what it stands for and how not to write it",
      label: "Names",
      use: "For",
      write: "Write",
    },
    pictures: {
      appIcon: { alt: "The app icon", name: "App icon", note: "A full square, for a mask to round." },
      lockupHorizontal: { alt: "The mark beside the wordmark, on a light background", name: "Horizontal, on light" },
      lockupHorizontalDark: { alt: "The mark beside the wordmark, on a dark background", name: "Horizontal, on dark" },
      lockupStacked: { alt: "The mark above the wordmark, on a light background", name: "Stacked, on light" },
      lockupStackedDark: { alt: "The mark above the wordmark, on a dark background", name: "Stacked, on dark" },
      markDark: { alt: "The mark on a dark background", name: "On dark" },
      markLight: { alt: "The mark on a light background", name: "On light" },
      markOneInk: { alt: "The mark in one color", name: "One color", note: "White on a color, black on paper." },
      size: {
        alt: "The mark for small sizes",
        name: "Never under 16px",
        note: "At 32px and below use the small mark: its faint tiles are stronger, so the fourth still shows. The wordmark stays at 14px or more.",
      },
      space: {
        alt: "The mark on its grid, with the width of one tile left clear on every side",
        name: "One tile clear on every side",
        note: "The mark is 64 units wide: a margin of 4, tiles of 24 with corners of 6, a gap of 8.",
      },
    },
    role: "Role",
    roles: {
      neutral50: "Ink on dark",
      neutral900: "Ink on light",
      sky400: "Lead tile on dark",
      sky500: "Theme color",
      sky600: "Lead tile on light",
    },
    smallest: (mark, word) => `mark ${mark}, word ${word}`,
    token: "Token",
    tokens: "Interface tokens",
    tokensCaption: "Interface tokens, light and dark",
    uses: { black: "black", onDark: "on dark", onLight: "on light", white: "white" },
  },

  buildingBlocks: {
    hooks: (count) => plural(count, "hook", "hooks"),
    more: (count) => ` and ${en.countWord(count)} more.`,
    primitives: (count) => plural(count, "primitive", "primitives"),
    style: (variant, merge) => `Style your own element like a component: \`${variant}\`, merged through \`${merge}\`.`,
    title: "Building blocks",
    unstyled: (names) => `Unstyled behaviour under the components: ${names}.`,
    variants: (count) => plural(count, "variant function", "variant functions"),
  },

  callout: {
    warning: "Warning: ",
  },

  chain: {
    fault: "At fault: ",
    picked: "Picked: ",
  },

  code: {
    copied: "Copied",
    copiedStatus: "Copied to clipboard",
    copy: "Copy code",
    failed: "Copy failed",
    failedStatus: "Copy failed. Select the code and copy it.",
    scrolls: (name) => (name === undefined ? "Code, scrollable" : `${name}, scrollable code`),
  },

  component: {
    install: "Install and set up",
    parts: (count) => plural(count, "part", "parts"),
  },

  consent: {
    accept: "Accept",
    accepted: "Page views are counted on every codefastlabs.com site.",
    change: (choices) => rich`Change it any time from ${choices} in the footer.`,
    close: "Close",
    decline: "Decline",
    declined: "Page views are not counted on any codefastlabs.com site.",
    figure: "The consent banner, as a visitor sees it",
    policy: "Privacy policy",
    question:
      "We count page views with Google Analytics and Vercel Web Analytics. Whether counting waits for your choice depends on your region. Your choice applies to every codefastlabs.com site.",
    title: "Privacy choices",
  },

  example: {
    captured: (path) => rich`Captured from ${path} · exit 0`,
    check: "check mark",
    clone: "clone of the repository",
    code: "Code",
    copyCommand: "Copy command",
    copyOutput: "Copy output",
    cross: "cross mark",
    excerpt: (file) => rich`Part of ${file}`,
    files: (name) => `Files of example ${name}`,
    output: "Output",
    outputScrolls: "Captured output, scrollable",
    runIn: (folder, clone) =>
      rich`Run it in ${folder} of a ${clone}, with nothing installed or built. The first time, npx asks to fetch tsx.`,
    runScrolls: "Run command, scrollable",
    title: (number, group) => (group === undefined ? `Example ${number}` : `Example ${number} · ${group}`),
    walkthrough: "Full walkthrough on GitHub",
  },

  filter: {
    clear: "Clear filter",
    label: (title) => `Filter ${title.toLowerCase()}`,
    next: "Search every page, or clear the filter.",
    none: (noun, query) => `No ${noun} matches “${query}”`,
    noun: (title) => {
      const many = title.toLowerCase();

      return [many.replace(/s$/, ""), many];
    },
    placeholder: "Title or word",
    placeholderWithApis: "Title or API, like scoped",
    reads: "The filter reads titles and summaries.",
    readsApis: (noun) => `The filter reads titles, summaries and the APIs each ${noun} names.`,
  },

  footer: {
    brand: "Brand",
    license: "Released under the MIT License.",
    privacy: "Privacy",
    resources: "Resources",
    sponsor: "Sponsor",
    tagline: "Open-source TypeScript packages from Codefast Labs.",
    thisPackage: "This package",
  },

  gallery: {
    categories: "Categories",
    category: "Category",
    every: (count) => `All ${String(count)} components`,
    explain: "Check the spelling, or search every component page.",
    filter: "Filter components",
    lead: (count, category) =>
      `${String(count)} ${category === undefined ? "components" : `in ${category}`}, A to Z. Each component is its own import path with its own page.`,
    noun: "component",
    placeholder: "Name, keyword or export",
    showAll: (total) => `Show all ${String(total)}`,
    showing: (shown, total, category) =>
      `Showing ${String(shown)} of ${String(total)}${category === undefined ? "" : ` in ${category}`}.`,
  },

  header: {
    changelog: (version) => `${version} changelog on GitHub`,
    github: "Codefast on GitHub",
    home: "codefastlabs home",
    main: "Main",
    sections: (site) => `${site} sections`,
  },

  hero: {
    programs: "Ways to write it",
  },

  install: {
    command: (manager) => `${manager} install command`,
    commandFor: (name) => `Install command for ${name}`,
    copy: "Copy install command",
    copyFor: (name) => `Copy install command for ${name}`,
    managers: "Package manager",
  },

  kinds: {
    explanation: { eyebrow: "Explanation", short: "Explanation" },
    "how-to": { eyebrow: "How-to guide", short: "How-to" },
    tutorials: { eyebrow: "Tutorial", short: "Tutorial" },
  },

  languages: {
    current: (name, code) => `Language: ${name}, ${code}`,
    title: "Language",
    untranslated: "Not translated yet",
  },
  logo: {
    brand: "Brand assets",
    copied: "Copied",
    copiedStatus: { lockup: "Lockup copied as SVG", mark: "Mark copied as SVG" },
    copy: { lockup: "Copy lockup as SVG", mark: "Copy mark as SVG" },
    failed: "Copy failed",
    failedStatus: "Copying the logo failed",
    menu: "Logo",
  },

  menu: {
    back: "Back to menu",
    close: "Close menu",
    title: "Menu",
  },

  nav: {
    all: (title) => `All ${title.toLowerCase()}`,
    allCommands: "All commands",
    allPresets: "All presets",
    apiOverview: "API overview",
    overlays: "Overlays",
    overview: (title) => `${title} overview`,
    presets: "Presets",
    title: "Docs",
  },

  notFound: {
    document: (site) => `Page not found — ${site}`,
    onHub: (site) => `${site} has no page here. Search every package, or start from the home page.`,
    onSite: (site) => `The ${site} docs have no page here. Search them, or start from the overview.`,
    otherPackages: "Looking for another package?",
    packages: "Or open a package",
    title: "No page at this address",
  },

  packageGrid: {
    onGithub: "Package on GitHub",
    show: "Show packages",
  },

  packages: {
    apps: "Apps",
    dau: "Vietnamese input for macOS",
    every: "All packages",
    groups: { Analytics: "Analytics", Architecture: "Architecture", Interface: "Interface", Tooling: "Tooling" },
    title: "Packages",
  },

  page: {
    backToTop: "Back to top",
    breadcrumb: "breadcrumb",
    home: "Home",
    concepts: "Concepts",
    edit: "Edit on GitHub",
    goHome: "Go to the home page",
    goOverview: "Go to the overview",
    loading: "Loading",
    next: "Next",
    onGithub: "On GitHub",
    onThisPage: "On this page",
    pager: "Pager",
    previous: "Previous",
    skip: "Skip to content",
    untranslated: {
      link: "Open the English page",
      text: "The text below is in English.",
      title: "This page is not translated yet",
    },
  },

  pageError: {
    lead: "Something went wrong while opening it. Check your connection, then reload the page.",
    reload: "Reload the page",
    title: "This page did not open",
  },

  preview: {
    code: "Code",
    demo: (name) => `${name} demo`,
    preview: "Preview",
    views: (heading) => (heading === undefined ? "Demo views" : `${heading} demo views`),
  },

  privacyChoices: {
    allow: "Allow analytics",
    applies: (domain) => `Applies to every ${domain} site.`,
    finding: "Finding the default for your region…",
    helps: "Helps decide which docs to improve first.",
    status: (allowed, mode) => `${allowed ? "On" : "Off"} · default for your region: ${mode}`,
    title: "Your choices",
  },

  promo: {
    type: "You type",
    writes: (title) => rich`${title} writes`,
  },

  props: {
    caption: (component) => `The props of ${component} most pages set, by part`,
    default: "Default",
    description: "Description",
    label: (component) => `${component} props`,
    none: "None",
    prop: "Prop",
    required: "required",
    type: "Type",
    when: (prop, values) => `when ${prop} is ${values.join(" or ")}`,
  },

  reference: {
    api: "API reference",
    open: (tab) => `Open the ${tab} tab`,
    presets: "Preset reference",
  },

  releases: {
    breaking: "Breaking",
    changelog: "changelog on GitHub",
    intro: (day, names) => `The latest, on ${day}, moved ${names}.`,
    latest: (day) => `Latest release · ${day}`,
    opens: "Each version opens that package’s changelog on GitHub.",
    untagged: "Not yet tagged",
  },

  requirements: {
    node: (version) => `Node.js ${version} or later`,
    peers: (names, count) => `${names} as ${count === 1 ? "a peer" : "peers"}`,
    typescript: (version) => `TypeScript ${version} or later`,
  },

  search: {
    again: "Try again",
    close: "Close search",
    describe: "Type to search. Arrow keys move through the results, Enter opens one, Escape closes.",
    failed: "The search index did not load",
    failedHint: "Check your connection and try again. Every page is also in the menu.",
    groups: { package: "Packages", page: "Pages", section: "Sections" },
    hub: "Search every package",
    keys: { close: "Close", move: "Move", open: "Open", toggle: "Open or close" },
    loading: "Loading the search index",
    none: (query) => `No results for “${query}”`,
    results: (count) => plural(count, "result", "results"),
    resultsList: "Results",
    site: (site) => `Search ${site} docs`,
    tryHub: "Try a package name or another word.",
    trySite: "Try another word.",
    ui: "Search components",
  },

  setup: {
    component: "2 · Import a component",
    styles: "1 · Import the styles, in this order",
  },

  specimen: {
    direction: "Reading direction",
    inPalette: (palette) => rich`, in ${palette}`,
    palette: "Palette",
    shows: (count, total) => {
      const word = en.countWord(count);

      return `${word.charAt(0).toUpperCase()}${word.slice(1)} of ${String(total)}`;
    },
  },

  storedItems: {
    caption: (domain) => `What the ${domain} sites store in your browser`,
    heads: { lasts: "Lasts", name: "Name", purpose: "Purpose", where: "Where" },
    label: "What the sites store",
    lasts: {
      appearance: (days) => `${String(days)} days; removed for Automatic`,
      days: (days) => `${String(days)} days`,
      fromChoice: (days) => `${String(days)} days from your choice`,
      untilCleared: "Until you clear it",
      untilClosed: "Until the tab closes",
    },
    optInRegions: "the EU, the UK, Iceland, Liechtenstein, Norway and Vietnam",
    places: { cookie: "Cookie", local: "Local storage", session: "Session storage" },
    purposes: {
      appearance: "Your light or dark choice, shared by every site",
      consent: "Whether you allowed analytics, shared by every site",
      packageManager: "The package manager the install tabs show",
      panels: "The panel sizes you set in a ui example",
      region: "Your region's default, looked up once a session",
      reissue: "Marks that the cookies were refreshed this session",
      scroll: "How far you scrolled a page, for when you come back to it",
      sidebar: "Whether you left a ui example's sidebar open",
    },
  },

  table: {
    keys: "Keyboard",
    scrolls: (label) => `${label}, scrolls sideways`,
    table: "Table",
  },

  tabs: {
    api: "API",
    commands: "Commands",
    components: "Components",
    examples: "Examples",
    guides: "Guides",
    overview: "Overview",
    presets: "Presets",
  },
};

/**
 * What only the site build says or looks for in English.
 *
 * @since 0.0.4
 */
export const enBuild: BuildMessages = {
  categories: "Components, by category",
  key: "Key",
  pages: "Pages",
  privacyChoices: [
    "Allow or stop analytics with the switch on ",
    "this page",
    ", or from ",
    " in the footer of every site. Analytics helps decide which docs to improve first.",
  ],
};

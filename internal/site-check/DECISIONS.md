# Decisions — `@internal/site-check`

## Charter

**Problem.** Some faults of a docs site exist only in a browser: text too faint in the dark, a page wider than a phone,
a link that ends under the header, a stop of the Tab key that nothing shows. The types, the tests and the build of the
site pass with each of them, so it takes a person who opens the right page, at the right width, to find one.

**Goals.**

- A pull request opens the pages of every site it reaches, in Chrome, and fails for a fault that a visitor would meet.
- Each rule is proved by a page of the tests that breaks it, and by one that does not.
- A developer, a design review and CI run the same command.
- A report names the fault once, with what was measured and the pages that have it.

**Non-goals.**

- Judging a design. Whether a part looks like its board is for the
  [design review](../../.claude/agents/design-reviewer.md).
- Testing what a component does when it is used. The tests of its package do.
- Comparing pictures with those of an earlier build.
- Other browsers than Chrome, and speed.
- Sites that `internal/docs-shell` does not draw.

## Every page is opened before the merge

**Status:** Accepted

**Context.** [The check of `internal/docs-shell`](../docs-shell/DECISIONS.md#every-page-is-checked-before-the-merge)
compiles every page before the merge and draws none. What only a browser shows was measured by hand with a script, on
the pages a change was thought to touch. A demo, a wide table or a long name goes wrong on one page of its kind, and a
change to a part can break a page that nobody thought of.

**Decision.** A job of CI builds each site that a pull request reaches, by what Turbo says is affected, and opens every
page of its sitemap and the one for an address it does not have. No page stands for the others. The job is split so that
it does not end after the other checks, and `SITE_CHECK_PART` gives a run its share of the pages of a large site. That
is a variable, which Turbo reads for this task alone: an argument after `--` changes the hash of every build in the run.

`pnpm --filter @apps/<site> site-check` is the same check by hand. It has Turbo build the site first, so it never opens
an old build. The package itself has no `build`, and its `turbo.jsonc` keeps its rules out of the build of the sites: a
changed rule checks every site again and builds none.

**Consequences.** A change to the shell builds and opens all the sites, and one to a package opens its own. A pull
request that reaches no site opens nothing. Chrome has to be installed where the check, or a test of it, runs.

## A fault fails the pull request, whoever made it

**Status:** Accepted

**Context.** The script compared a build with the live site and told only what was new. The live site is deployed at set
hours, so it is behind `main`, and a fault that it had stayed for good: each run counted it and passed.

**Decision.** `main` has no fault that a rule can tell, so nothing is compared and no list of known faults is kept. A
page with a fault is opened once more with little else running, and the fault counts when it is there again. The report
also tells what only one of the two looks found, since a fault that comes and goes is one too. A new rule comes with the
fixes for all that it finds.

**Consequences.** What the check reports is the pull request's, except after an upgrade of Chrome or axe, whose new
findings are fixed where they show up.

## Two visitors open each page

**Status:** Accepted

**Context.** A page looks and acts otherwise by its width, its color scheme, how it is reached and what the visitor
chose before. Measuring every mix would take many times as long and find little more.

**Decision.** One visitor comes on a laptop by day. It follows a link of the page, then the page is measured at ten
widths, and most closely at that of the laptop and of a phone. The other comes on a phone at night, by an address that
names a heading, and uses the outline; what depends on the colors is measured again in the dark. Both have declined to
be counted, because the question lies over a corner of the page, where nothing can be measured. Newcomers from two
countries are asked it first, on the home page, and it is measured there.

Demos are started before anything is measured, since one that sleeps lacks what its component adds. What stands in a
demo is held to the rules of WCAG and not to those of the page: its links may lead nowhere.

A rule lets a finding pass only when no visitor meets it. `LET_PASS` in `src/in-page/axe.ts` lists each with the reason.

**Consequences.** A choice inside a menu, a dialog or an open panel is not measured, unless a demo shows it open.

## The rules are modules that the page imports

**Status:** Accepted

**Context.** Playwright runs a function in a page by sending its source, so the function can use nothing around it. A
rule written so repeats what it shares with the next one, or stands with all the others in one function, and a test
runner that rewrites the source breaks it.

**Decision.** The rules are modules in `src/in-page`. The server that serves the site sends them without their types
under an address of their own, with axe, and `inPage` in `src/visitor.ts` calls one by its name with the types of the
module.

**Consequences.** Nothing is bundled, and a rule imports what it needs. A type of its arguments or its result has to
survive JSON.

## The build is served as Vercel serves it

**Status:** Accepted

**Context.** A server for static files answers an unknown address, a redirect, a header or a call to the server with
something else than the deployed site, and each of them has been the fault on a page. `vercel dev` needs an account.

**Decision.** `src/site.ts` follows the `routes` of `.vercel/output/config.json` step by step and calls the server
function of the build for what no file answers. It refuses a kind of route that it does not know. Chrome reaches no
other host.

**Consequences.** An upgrade of Nitro that writes another kind of route stops the check with that route in the message.

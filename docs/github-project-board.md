# The GitHub Projects board

The work board is [`orgs/codefastlabs/projects/4`](https://github.com/orgs/codefastlabs/projects/4) (project ID
`PVT_kwDOBoFaAM4BfM8Z`): a private Projects v2 board at org level, linked into `codefastlabs/codefast`.

## The model

**The board tracks issues, not pull requests.** An issue moves from `Inbox` to `Done` almost entirely automatically; a
PR only changes the status of the issue it links to and never appears as a card.

The `Auto-add to project` filter is `is:issue is:open -label:dependencies -label:github-actions`. The Changesets release
PR and a PR with no linked issue never reach the board. A project's auto-add filter does not support `author:`, so bots
cannot be excluded by author; admitting issues only is what keeps them out.

Ideas and learning goals that serve the repo are **draft issues** (`Kind: idea` or `learn`, parked in `Someday`): they
burn no issue number and notify no one, and **Convert to issue** hands them to the workflows when they ripen. Learning
unrelated to the repo does not belong on the board. The vision lives in the project README.

The board stays private. What everyone can read is the pinned issue
["What comes next"](https://github.com/codefastlabs/codefast/issues/1827): the next issues in order, without dates. Edit
it when one of them starts, closes or changes its place.

## Fields

| Field     | Type          | Meaning                                                                                          |
| --------- | ------------- | ------------------------------------------------------------------------------------------------ |
| `Status`  | single-select | The stage — see [Status and rhythm](#status-and-rhythm)                                          |
| `Package` | single-select | Which workspace area the work is in; three of the four views group by it                         |
| `Kind`    | single-select | `feat` · `fix` · `perf` · `docs` · `dx` · `chore` · `idea` · `learn`                             |
| `Target`  | text          | Which downstream project needs this — not a version milestone, since each package versions alone |

The current `Package` options come from the read query in [Changing the configuration](#changing-the-configuration).
`Kind` and `Target` have no workflow filling them in; set them at triage. There is no `Priority` or `Size`: the order of
the `Next` column is the priority.

## Status and rhythm

| Stage         | Meaning             | Set by                              | Rule                                          |
| ------------- | ------------------- | ----------------------------------- | --------------------------------------------- |
| `Inbox`       | not yet triaged     | a workflow, when an item is added   | empty every week — move to `Next`, or close   |
| `Someday`     | deliberately parked | hand                                | re-read every release: "is this still right?" |
| `Next`        | committed to        | hand                                | untouched for 30 days → close it              |
| `In progress` | being worked on     | hand                                | at most one item                              |
| `In review`   | a PR is open        | a workflow, when a PR links it      | —                                             |
| `Done`        | finished            | a workflow, on issue close/PR merge | dragging here closes the issue                |

Park an idea in `Someday`, never `Done`: `Auto-close issue` closes draft issues too.

The seven enabled workflows: `Auto-add to project` (the filter above), `Item added to project` → `Inbox`,
`Pull request linked to issue` → `In review` on the issue, `Item closed` and `Pull request merged` → `Done`,
`Auto-close issue` (closes an issue moved to `Done`), and `Auto-add sub-issues to project`.

| View         | Layout | Group     | Filter              | Use                                         |
| ------------ | ------ | --------- | ------------------- | ------------------------------------------- |
| `Board`      | board  | `Status`  | —                   | day-to-day work                             |
| `By package` | table  | `Package` | —                   | what is outstanding in which package        |
| `Perf`       | table  | `Package` | `label:performance` | the regression → benchmark → changeset loop |
| `Ideas`      | table  | `Package` | `kind:idea,learn`   | the `Someday` re-read each release          |

A view number is never reissued after a deletion, so the numbering has gaps. A timeline view would need a DATE field;
add a `Target date` rather than changing `Target`.

## Changing the configuration

The `gh` token needs `gh auth refresh -s project,read:project`. Read the whole state before and after every change:

```bash
gh api graphql -f query='{ organization(login:"codefastlabs"){ projectV2(number:4){
  fields(first:20){ nodes{ ... on ProjectV2SingleSelectField { id name options{ id name } } } }
  views(first:10){ nodes{ number name layout filter groupByFields(first:2){nodes{... on ProjectV2FieldCommon{name}}} } }
  workflows(first:20){ nodes{ name enabled } } } } }'
```

- **Single-select options:** `updateProjectV2Field` replaces the whole list, so send every option back with its existing
  `id` and omit `id` only for new ones. An option sent without its `id` is a new option, and every workflow that pointed
  at the old one silently loses its target. `name`, `color` (`GRAY` `BLUE` `GREEN` `YELLOW` `ORANGE` `RED` `PINK`
  `PURPLE`) and `description` are required.
- **Built-in workflows are UI-only** (`…/projects/4/workflows`); GraphQL can only delete one.
  `Save and turn on workflow` saves but leaves it off — flip the toggle too. `enabled: true` does not prove the target
  is intact; check the workflows page for a red warning icon.
- **The auto-add filter** supports `is:`, `-label:` and custom fields (`kind:idea,learn`), but not `author:`, and offers
  no autocomplete; the red error under the box is the check.
- **Group-by is UI-only** (`ProjectV2ViewConfigurationInput` takes only `visibleFieldIds`): `View` → `Group by` →
  `Save view`, then `Save` in the confirmation dialog, or the change is lost on reload. An empty board shows no group
  headers, so confirm with the read query.
- **Views:** `createProjectV2View` takes no `filter`; set it with `updateProjectV2View` in a second call.
  `deleteProjectV2View` returns only `clientMutationId`.
- **Project README:** `updateProjectV2` takes `title`, `shortDescription`, `readme`, `closed` and `public`.
- **Draft issues:** `addProjectV2DraftIssue` creates one, `deleteProjectV2Item` removes it, and
  `convertProjectV2DraftIssueItemToIssue` promotes it.

A private board answers anonymous access with 404, so a 404 in a browser that is not signed in says nothing about the
URL.

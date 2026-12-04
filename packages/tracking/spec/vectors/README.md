# Conformance Vectors

Machine-readable versions of the conformance vectors in each spec document, so an implementation in **any language** can
run them as a test suite instead of transcribing prose.

Each `<area>.json` file projects one document's Conformance section; its `spec` field names that document, relative to
the directory holding the file. The prose vectors in the documents are the human-readable source of truth, and each JSON
vector's `source` field names the prose vector it projects. [`vector.schema.json`](vector.schema.json) validates the
file shape. Only this directory is the contract: a proposal's vectors live beside it in `proposals/vectors/`, in the
same format.

## File format

```jsonc
{
  "area": "consent", // short area name, matching the file basename
  "spec": "../spec-consent.md", // the document these vectors project, relative to this file's directory
  "vectors": [/* Vector[] */],
}
```

A **Vector** is one of two kinds:

- **`"pure"`** — a deterministic function of its input. Runnable as `assert(operation(input) ≈ expect)`.

  ```jsonc
  {
    "id": "consent.region.de", // stable, unique, dotted
    "source": "V1", // the prose vector id in the spec document
    "summary": "German country code resolves to the eu region",
    "kind": "pure",
    "operation": "resolveRegionFromCountryCode",
    "input": { "countryCode": "de" },
    "expect": { "region": "eu" },
  }
  ```

- **`"scenario"`** — a behavioural given/when/then. The implementation supplies a harness that sets up `given`, invokes
  `when`, and asserts `expect`.

  ```jsonc
  {
    "id": "tracker.consent-denied.exempt-only",
    "source": "V2",
    "summary": "Consent denied: only exempt destinations receive, identifier-free",
    "kind": "scenario",
    "given": { "consent": { "ads": false, "analytics": false }, "destinations": ["required:D_req", "exempt:D_ex"] },
    "when": "track('signup', { plan: 'pro' })",
    "expect": { "received": { "D_ex": 1, "D_req": 0 }, "anonymousId": "", "anonymousIdCallableInvocations": 0 },
  }
  ```

## `expect` conventions

`expect` is a free object; these keys are conventional across files:

- pure value fields (`region`, `mode`, `decision`, …) — assert equality with the operation's return.
- `"error": true` (optionally `"errorContains": [ "substring", … ]`) — the operation MUST raise.
- `"valid": true | false` — for guard/predicate operations.
- `"none": true` — the operation returns the language's "absent" (null/undefined/None/Option.none).

## `operation` / `when` names

These name the spec's abstract operation, not a TypeScript symbol — an implementation maps them to its own function
names. They are stable identifiers in the spec's own vocabulary.

## Legal premises

`"uncertain": true` marks a vector whose underlying legal premise needs counsel review. The vector tests that an
implementation behaves as specified, not that the premise is settled.

## Running them

There is no bundled runner. Each implementation writes a thin adapter that loads a file, calls the named operation for
each `pure` vector and compares the result to `expect`, and drives its own harness for each `scenario` vector.

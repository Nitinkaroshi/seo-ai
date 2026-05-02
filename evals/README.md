# Evaluation Harness

Detects regressions in AI agent outputs when prompts or models change.

## Run

```bash
# Set whichever provider key your project uses
OPENAI_API_KEY=sk-... npm run eval

# Filter by case name (glob)
OPENAI_API_KEY=sk-... npm run eval anchor*
```

The harness exits non-zero on any failure, so it's CI-friendly. (We don't run it in
default CI because it costs real tokens — gate it on a label like `run-evals` or run
on a schedule.)

## Adding a case

Drop a JSON file in `evals/cases/`:

```json
{
  "name": "my-case",
  "agent": "ContentAgent.generateOutreachEmail",
  "description": "Why this matters in one line.",
  "input": { "project": { ... }, "opportunity": { ... } },
  "assertions": [
    { "type": "minLength", "path": "body", "min": 200 },
    { "type": "noBannedPhrases", "path": "body", "phrases": ["valued customer"] }
  ]
}
```

## Assertion types

| Type | Args | Use it for |
|------|------|-----------|
| `hasKey` | `path`, optional `minLength` | Field presence + minimum length |
| `minLength` / `maxLength` | `path`, `min`/`max` | String or array length bounds |
| `numberInRange` | `path`, `min`, `max` | Numeric clamps (e.g. estimated time) |
| `wordCountInRange` | `path`, `min`, `max` | Prose length checks |
| `noBannedPhrases` | `path`, `phrases[]` | Detect template/spam tells |
| `noExactMatchDominance` | `keyword`, `maxOccurrences` | Anchor portfolio over-optimization |

## Adding new assertion types

Edit the `ASSERTIONS` object in `evals/run.js`. Each handler takes `(output, assertion)` and returns either a failure string or `null`.

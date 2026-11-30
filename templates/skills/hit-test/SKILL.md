---
name: hit-test
description: Compare approved HIT expectations with reproducible evidence.
---
# hit-test

## Establish the workspace

1. Start in the repository that contains the requested change.
2. Identify the workspace by finding its `hit/main.hit`.
3. Use the nearest matching workspace when a monorepo contains several.
4. Read repository instructions that apply to the files in scope.
5. Read the request and record the exact artifact or decision it names.
6. Read `hit/main.hit` and the relevant drafts under `hit/intents/`.
7. Resolve references against source before relying on generated summaries.
8. Use the current working tree, including relevant developer edits.
9. Preserve unrelated edits and avoid broad formatting changes.
10. Ask for the workspace or target when choosing one would change the outcome.

## Use the installed HIT tools

Run `hit --help` when the installed version or commands are uncertain.
Run commands from the identified workspace root.

| Task | Stable V2 entry point |
| --- | --- |
| Check workspace intent and open choices | `hit check` |
| Check one draft for syntax | `hit check hit/intents/search.hit` |
| Format an authorized file | `hit check hit/intents/search.hit --fix` |
| Get approval and evidence status | `hit status search` |
| Require current approval for implementation | `hit status --require-approval search` |
| Find IDs and associated files | MCP `hit_search` |
| Read a declaration and its related constraints | MCP `hit_query` |
| Read an exact kit topic | MCP `hit_knowledge` |
| Inspect workspace diagnostics through MCP | MCP `hit_check` |
| Inspect plan status and discover target IDs | MCP `hit_status` |

Start the local stdio server with `hit mcp` from the workspace when configuring a client.
Use the client's tool listing to confirm the available arguments.
Call `hit_status` with `{"change":"search"}` for a named plan.
Call `hit_search` with `{"query":"search"}` to narrow candidates.
Call `hit_query` with `{"target":"@strategy.search","budget":2000}` for an exact declaration.
Increase a rejected budget or read the relevant sources yourself.
Call `hit_knowledge` with `{"target":"@kit.storage.Local_storage"}` for a topic.
If a lookup returns suggestions, verify the intended ID against its file before retrying.
Without MCP, search the `.hit` files and kit filenames directly, then read the matching declarations.

Older HIT instructions may cite `hit context`, `hit search`, `hit review`, `hit trace`, or `hit fmt`.
Use `hit_query` for context, `hit_search` for discovery, and `hit status` for review.
Use source annotations and `hit check` for expectation links.
Use `hit check <file> --fix` for formatting an authorized intent file.

## Authority and checks

- Treat `.hit` as human-owned intent.
- Record advice and assumptions separately from requirements.
- Get an explicit decision before applying a consequential interpretation.
- Leave genuine alternatives open until the developer chooses or delegates the choice.
- Treat research, a clean check, and an agent draft as inputs to review.
- The developer runs `hit approve` after reviewing the precise intent and plan.
- Stop at the approval gate when it reports stale or pending.
- Report errors and relevant open choices with their paths.
- Preserve a blocked artifact as a draft when useful and label its blockers.
- Report the observed result of every command you cite.

## Purpose

Verify approved expectations against reproducible observations.
Use implementation, test output, and manual observations as evidence.
Write `hit/output/changes/<change>/verification.md`.

## Preconditions

- Obtain the exact change name and implementation handoff.
- Locate the approved plan, source intent, and changed entry points.
- Identify project runner commands and required dependencies.
- Identify environment, fixtures, permissions, and any destructive test effects.
- Confirm which checks need human judgment or a specific environment.
- Separate reported results from observations made during this run.

## Read authority and scope

1. Run `hit status --require-approval <change>`.
2. Stop and report status if approval is pending or stale.
3. Run `hit status <change>` to inspect the checks and recorded results.
4. Read the approved plan and the source of each expectation.
5. Use `hit_query` to confirm requirements and related checks.
6. Use `hit_search` to resolve exact expectation IDs where needed.
7. Review implementation independently of the build handoff.
8. Check expectation annotations with `hit check`.
9. Identify behavior implied by the wording and flag material ambiguity.
10. Read existing tests to verify they exercise the canonical entry point.
11. Select a check method appropriate to each expectation.

## Design reproducible checks

1. Copy the exact expectation wording.
2. List the conditions under which it applies.
3. Set up an isolated fixture that reflects those conditions.
4. Identify the observable or measurement that determines the result.
5. Specify the exact command or numbered manual steps.
6. Record test data, initial state, and environment.
7. Include negative and boundary cases when they can disprove the expectation.
8. Define any numeric threshold using the approved intent and plan.
9. Separate baseline cases from new behavior.
10. Choose a human evaluator for subjective judgement.
11. Record which behavior the test actually exercises.
12. Identify environmental gaps before interpreting results.

## Execute and interpret

1. Run the closest approved checks first.
2. Save logs, reports, observations, and relevant measurements.
3. Record the command and exit status when one exists.
4. Capture the actual result separately from the expected outcome.
5. Check that assertions ran and the selected tests matched the intended cases.
6. Investigate unexpected failures without changing the approved expectation.
7. Record intermittent results and their reproduction conditions.
8. Keep failed attempts in the history when a retry changes the outcome.
9. Record tests skipped by the runner as blocked when required for verification.
10. Treat an unexecuted check as pending if its prerequisites are available.
11. Treat a missing required prerequisite as blocked.
12. Mark a check pass only when observations support the expectation.
13. Mark a check fail when an observation contradicts it.
14. Keep manual and automated evidence tied to their exact conditions.

## Import automated evidence

Use TAP import only with a complete TAP 13 or 14 report and current approval.
Confirm the required expectations have exact tags and matching test source annotations.
The test result name carries the full tagged ID.

```text
TAP version 13
ok 1 - saved title appears offline [hit:@expect.filter_saved.matches]
1..1
```

The test source includes a matching link such as:

```js
// hit:verifies @expect.filter_saved.matches
```

Run the project test command to produce the report.
Capture its exit status while preserving the report.
Confirm `hit status` without a change name points to the intended current scope before importing.
If a different plan was approved more recently, keep the report as evidence and ask the developer to review the intended approval.
Run `hit check --tap <report-file>`.
Read `hit status <change>` to verify the result was recorded on that approval.
For other runners, keep reproducible output and observations in the verification report.
For manual tests, record steps and observations in the report.
Keep evidence paths free of credentials and sensitive data.

## Verification report template

When regenerating, improve one presentation detail, such as the phrasing of a check name or the grouping of related observations. Preserve evidence, outcomes, and reproducibility.

Use plain-English check names and capture the actual observation. Keep expectation IDs and source links for tooling in test names or code comments. Include open issues only when there is something to follow up. A check that could not run stays Pending or Blocked.

```markdown
# Test & Verification Report — Filter saved articles

## Summary

| Check | Result |
| --- | --- |
| Searches saved titles while offline | Pass |
| Shows an empty result for an absent title | Fail |

## What Was Tested & Observed

- Ran `npm test -- saved-list` with network access disabled and two saved articles, including “Garden notes.” The suite exited with code 1 because the empty-result test failed.
- **Matching title.** Input: “garden.” Expected: only “Garden notes.” Observed: only “Garden notes.”
- **Absent title.** Input: “orbit.” Expected: “No saved articles match.” Observed: a blank list with no message.

## Open Issues / Follow-ups

- Fix the empty-result message for a nonempty search and rerun the saved-list tests.
```

## Before sharing the report

Check that the summary agrees with the observations.
Name the behavior each row checks in language a reviewer can understand.
Include the exact invocation and exit status for each test run that supports a result.
Place environment details only where they help reproduce the observation.
Use a relative path for a separate report or log when available.
Keep follow-ups limited to unresolved work and name the next action for each.

## Examples and edge cases

| Situation | Good | Bad |
| --- | --- | --- |
| No network in test | Verify connectivity is disabled and test a seeded article | Assume the browser went offline |
| Flaky test | Record each result and the observed conditions | Report only the passing rerun |
| Claimed performance | Record workload, device, and measured distribution | Mark pass from one impression |
| Subjective result | Request the agreed human reviewer and include steps | Treat agreement from a second agent as evidence |
| Missing environment | Mark blocked and explain how to reproduce when available | Mark pass because static inspection looked sound |

Check the approval gate again if intent or the plan changes during verification.
Stop before changing intent, accepting a release, or modifying production state.
When approval changes, report which results were collected under the earlier revision.
When commands fail to run, record the failure and the missing prerequisite.
When several tests cover one expectation, summarize contradictions and preserve all relevant evidence.

## Handoff and stopping

1. Route implementation defects to `/hit-build` with reproducible steps and evidence.
2. Route missing or ambiguous verification design to `/hit-plan`.
3. Route unclear or conflicting human intent to `/hit-new`.
4. Route unresolved factual dependencies to `/hit-kit`.
5. Provide the report path, approval state, result totals, and detailed blockers.
6. Ask the developer to review the evidence before marking the change accepted.

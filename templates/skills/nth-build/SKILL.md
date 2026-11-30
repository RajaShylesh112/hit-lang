---
name: nth-build
description: Implement an explicitly approved NTH plan within its scope.
---
# nth-build

## Establish the workspace

1. Start in the repository that contains the requested change.
2. Identify the workspace by finding its `nth/main.nth`.
3. Use the nearest matching workspace when a monorepo contains several.
4. Read repository instructions that apply to the files in scope.
5. Read the request and record the exact artifact or decision it names.
6. Read `nth/main.nth` and the relevant drafts under `nth/intents/`.
7. Resolve references against source before relying on generated summaries.
8. Use the current working tree, including relevant developer edits.
9. Preserve unrelated edits and avoid broad formatting changes.
10. Ask for the workspace or target when choosing one would change the outcome.

## Use the installed NTH tools

Run `hit --help` when the installed version or commands are uncertain.
Run commands from the identified workspace root.

| Task | Stable V2 entry point |
| --- | --- |
| Check workspace intent and open choices | `hit check` |
| Check one draft for syntax | `hit check nth/intents/search.nth` |
| Format an authorized file | `hit check nth/intents/search.nth --fix` |
| Get approval and evidence status | `hit status search` |
| Require current approval for implementation | `hit status --require-approval search` |
| Find IDs and associated files | MCP `nth_search` |
| Read a declaration and its related constraints | MCP `nth_query` |
| Read an exact kit topic | MCP `nth_knowledge` |
| Inspect workspace diagnostics through MCP | MCP `nth_check` |
| Inspect plan status and discover target IDs | MCP `nth_status` |

Start the local stdio server with `hit mcp` from the workspace when configuring a client.
Use the client's tool listing to confirm the available arguments.
Call `nth_status` with `{"change":"search"}` for a named plan.
Call `nth_search` with `{"query":"search"}` to narrow candidates.
Call `nth_query` with `{"target":"@strategy.search","budget":2000}` for an exact declaration.
Increase a rejected budget or read the relevant sources yourself.
Call `nth_knowledge` with `{"target":"@kit.storage.Local_storage"}` for a topic.
If a lookup returns suggestions, verify the intended ID against its file before retrying.
Without MCP, search the `.nth` files and kit filenames directly, then read the matching declarations.

Older NTH instructions may cite `nth context`, `nth search`, `nth review`, `nth trace`, or `nth fmt`.
Use `nth_query` for context, `nth_search` for discovery, and `hit status` for review.
Use source annotations and `hit check` for expectation links.
Use `hit check <file> --fix` for formatting an authorized intent file.

## Authority and checks

- Treat `.nth` as human-owned intent.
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

Implement the approved behavior within the reviewed scope.
Preserve the authorizing `.nth` files and approved plan.
Leave working code, meaningful test changes, and a verification handoff.

## Preconditions

- Obtain the exact change name from the developer or planning handoff.
- Locate `nth/output/changes/<change>/plan.md`.
- Confirm the requested implementation refers to that plan.
- Read applicable repository instructions before changing files.
- Identify the required toolchain and tests.
- Ensure relevant working tree edits can be preserved.

## Verify authority

1. Run `hit status --require-approval <change>`.
2. Stop before editing if the gate exits nonzero.
3. Run `hit status <change>` for details and the next step if blocked.
4. Read the approved plan and the exact declarations it names.
5. Use `nth_query` to confirm constraints and expectations as needed.
6. Review kit references when the plan relies on their facts.
7. Read source and tests for the named entry points.
8. Run `hit check` and record any pre-existing issues.
9. Identify the approved scope and associated checks.
10. Compare the plan's assumptions with observed repository behavior.
11. Verify access to any service or fixture needed by the plan.
12. Stop on a consequential mismatch and report why approval needs review.

## Prepare a baseline

1. Capture the relevant working tree diff.
2. Identify existing changes owned by the developer.
3. Capture the current test behavior for the affected entry point.
4. Identify the smallest behavior check that exercises the approved change.
5. Confirm test data and dependencies are safe for the environment.
6. Record failing checks that predate the work.
7. Confirm any recent branch change has not invalidated approval.
8. Plan a sequence that can be validated incrementally.

## Implement from the approved plan

Treat **3. Component Design**, **4. Design Decisions**, and **5. Implementation Plan** in `plan.md` as the exact scope. Implement every item, including planned edge cases and tests, in the specified order. Follow **6. Verification** for the required checks. Keep the diff limited to those items. Extra flags, speculative refactors, and unrequested features require their own approved change.

If a requirement is infeasible or contradicts the codebase, stop the build. Report the exact plan item, the relevant file or failing check, and any partial work. Return it to `/nth-plan` for correction and fresh approval before resuming. Do not substitute a workaround, omit an item, or change the plan yourself.

1. Start with the first task whose dependencies are available.
2. Use the existing architecture and interfaces.
3. Reuse project conventions for errors, logging, configuration, and testing.
4. Preserve behavior callers rely on outside the requested change.
5. Handle existing data and supported inputs.
6. Handle failures at the boundaries named in the plan.
7. Keep partial-write or retry behavior consistent when state can change.
8. Implement the empty, invalid, and boundary cases specified by the plan.
9. Implement every planned test and run every required check.
10. Keep routine coding decisions within delegated scope.
11. Document assumptions that affect verification.
12. Avoid bundling unrelated refactors or formatting.
13. Use existing source or tests to show expectation coverage.
14. Read the diff before advancing to the next task.
15. Run the closest relevant tests after each meaningful slice.
16. Stop and request a decision before adding new product behavior.
17. Recheck the approval gate if intent, plan, or approval state changes during work.

## Link expectations

For every named expectation implemented by the change, add `nth:implements` beside its implementation and `nth:verifies` beside its test. Use the actual source comment syntax, such as `#` in Python or `//` in JavaScript. Validate the full IDs with `hit check`. If a required expectation has no tag, ask the developer to add one or authorize the intent edit before proceeding.
Use the full tagged expectation ID, including its declaration name.
Use the comment syntax supported by the surrounding source.

```js
// nth:implements @expect.filter_saved.matches
// nth:verifies @expect.filter_saved.empty
```

Put implementation links beside the code that owns the behavior.
Put verification links beside tests that exercise the behavior.
Use an exact ID from the intent, including its casing.
Keep links specific enough to locate meaningful code.
Use `hit check` to catch invalid or dangling references.
Use a named test result tag for subsequent TAP import when the plan calls for it.
An annotation records a relationship and needs a real test result or observation to establish verification.

## Run checks before handoff

1. Run the plan's local verification commands that apply to implementation.
2. Run tests for adjacent behavior when the changed component shares callers.
3. Run linting or type checks for the affected area if the repo provides them.
4. Check error and rollback cases when a persistent operation changed.
5. Review the final diff for new unrelated changes.
6. Run `hit check` and keep the output.
7. Run `hit status --require-approval <change>` again.
8. Capture exact commands and exit codes.
9. List checks that could not be run and the missing prerequisites.
10. Make evidence artifacts available to the verifier.
11. Distinguish partial completion from work that is ready for verification.

## Handoff template

```markdown
# Build handoff for filter-saved

## Authority
- Plan path and exact scope ID
- Last approval gate command and exit status

## Delivered behavior
- Entry point and changed file paths
- Tasks completed and any still open
- Meaningful behavior preserved

## Checks run
| Command | Result | Artifact or output |
| --- | --- | --- |
| hit check | Exit 0 | Output summary |
| Project test command | Record observed status | Test report path |

## Expectation links
- Exact IDs and implementation or verification locations

## Deviations and blockers
- What changed, what remains, and decisions required

## Verification handoff
- Change name, test setup, commands, evidence paths, and outstanding manual checks
```

## Examples, stopping, and next skill

| Situation | Good | Bad |
| --- | --- | --- |
| Plan is stale | Stop, report the change, and ask for review | Apply implementation from the old plan |
| Requirement is ambiguous | Describe the consequence and ask for a decision | Rewrite the expectation to match the code |
| Test fails before edits | Capture the baseline with the command and result | Hide it or attribute it to the new work |
| Implementation passes locally | Hand off the exact commands and conditions | Mark the change accepted |
| Deployment is needed for verification | Record the environment and required authorization | Deploy on the strength of plan approval |

Route a new product decision to `/nth-new`.
Route a changed implementation scope or design to `/nth-plan`.
Stop when a prerequisite would require deployment, permissions, or access outside the request.
Hand off to `/nth-test` with the change name, plan, changed files, expectations, and reproducible commands.
Leave approval and final acceptance to the developer.

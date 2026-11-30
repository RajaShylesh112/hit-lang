---
name: nth-plan
description: Compile selected intentions into one reviewable implementation plan.
---
# nth-plan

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

Run `nth --help` when the installed version or commands are uncertain.
Run commands from the identified workspace root.

| Task | Stable V2 entry point |
| --- | --- |
| Check workspace intent and open choices | `nth check` |
| Check one draft for syntax | `nth check nth/intents/search.nth` |
| Format an authorized file | `nth check nth/intents/search.nth --fix` |
| Get approval and evidence status | `nth status search` |
| Require current approval for implementation | `nth status --require-approval search` |
| Find IDs and associated files | MCP `nth_search` |
| Read a declaration and its related constraints | MCP `nth_query` |
| Read an exact kit topic | MCP `nth_knowledge` |
| Inspect workspace diagnostics through MCP | MCP `nth_check` |
| Inspect plan status and discover target IDs | MCP `nth_status` |

Start the local stdio server with `nth mcp` from the workspace when configuring a client.
Use the client's tool listing to confirm the available arguments.
Call `nth_status` with `{"change":"search"}` for a named plan.
Call `nth_search` with `{"query":"search"}` to narrow candidates.
Call `nth_query` with `{"target":"@strategy.search","budget":2000}` for an exact declaration.
Increase a rejected budget or read the relevant sources yourself.
Call `nth_knowledge` with `{"target":"@kit.storage.Local_storage"}` for a topic.
If a lookup returns suggestions, verify the intended ID against its file before retrying.
Without MCP, search the `.nth` files and kit filenames directly, then read the matching declarations.

Older instructions may cite `nth context`, `nth search`, `nth review`, `nth trace`, or `nth fmt`.
Use `nth_query` for context, `nth_search` for discovery, and `nth status` for review.
Use source annotations and `nth check` for expectation links.
Use `nth check <file> --fix` for formatting an authorized intent file.

## Authority and checks

- Treat `.nth` as human-owned intent.
- Record advice and assumptions separately from requirements.
- Get an explicit decision before applying a consequential interpretation.
- Leave genuine alternatives open until the developer chooses or delegates the choice.
- Treat research, a clean check, and an agent draft as inputs to review.
- The developer runs `nth approve` after reviewing the precise intent and plan.
- Stop at the approval gate when it reports stale or pending.
- Report errors and relevant open choices with their paths.
- Preserve a blocked artifact as a draft when useful and label its blockers.
- Report the observed result of every command you cite.

## Purpose and deliverable

Translate selected intent into a reviewable engineering specification.
Write `nth/output/changes/<change>/plan.md`.
The plan connects authorizing declarations to concrete implementation tasks and verification.
Use a short change name such as `filter-saved`.

## Preconditions

- Identify the exact strategy and related problem and goal.
- Confirm the developer selected the strategy or explicitly delegated its selection.
- Identify the named change and any existing plan.
- Read applicable repository instructions and implementation constraints.
- Obtain access to relevant files and tests.
- Identify dependencies that need investigation before committing to a design.

## Gather facts

1. Run `nth check` and record diagnostics that affect the selected change.
2. Discover the strategy with `nth_search`.
3. Read the strategy and governing constraints with `nth_query` and source files.
4. Read the expectation text and exact IDs.
5. Follow relevant knowledge references with `nth_knowledge`.
6. Identify any unresolved `select` blocks.
7. Record developer decisions and explicitly delegated choices.
8. Inspect entry points, call sites, and current tests.
9. Identify affected files by their actual paths.
10. Describe the current behavior and reproduce the gap when feasible.
11. Record existing validation or test failures separately.
12. Find consumers, stored data, and configuration that must remain compatible.
13. Identify access requirements and environmental assumptions.
14. Review the existing approval with `nth status <change>` before replacing a plan.

## Design the plan

1. State the planned outcome in user-visible terms.
2. Cite the authorizing declaration and source location.
3. List exact requirements and preferences with their origins.
4. Bound the change by entry points and affected users.
5. Describe excluded scope where it matters to review.
6. Describe component responsibilities and interfaces.
7. Outline data flow, state transitions, and failure modes that affect expectations.
8. Identify the smallest unit of work that can be checked independently.
9. Order tasks by dependency.
10. Give each task a path, behavior change, and completion condition.
11. State how existing inputs and data continue to work.
12. Document rollback or recovery when state changes can fail partway.
13. Explain routine trade-offs the developer has delegated.
14. Surface decision points that require developer authority.
15. Connect each expectation to a verification procedure.
16. Include regression and boundary cases tied to specific risks.
17. Specify the evidence format and any required test environment.
18. Label unknown paths or feasibility as investigation tasks.

## Plan template

```markdown
# Plan for filter-saved

## Outcome
Readers can filter saved titles while offline.

## Authorizing intent
- Strategy: @strategy.filter_saved in nth/intents/search.nth
- Governing problem and goal: include exact IDs and paths
- Relevant kit topics and the claims used

## Constraints and decisions
| Item | Origin | Effect on the design |
| --- | --- | --- |
| Offline access | Strategy must | Search the existing local data |
| Existing list interface | Strategy prefer | Reuse the established controls |

## Current behavior
- Entry point and component ownership
- Reproduction and observed result
- Existing behavior that needs coverage

## Proposed behavior
- Inputs, outputs, and state transitions
- File and interface changes
- Error handling and user feedback
- Compatibility and excluded scope

## Ordered implementation
1. Inspect the existing saved-title query and its callers.
2. Add local filtering at the identified source path.
3. Wire the filter into the identified list entry point.
4. Add matching, empty, cleared, and offline checks.

## Verification
| Expectation | Procedure | Expected observation | Evidence |
| --- | --- | --- | --- |
| @expect.filter_saved.matches | Search for a seeded title offline | The matching title appears | Test output and fixture |
| @expect.filter_saved.empty | Search for an absent title | The empty result message appears | Test output and fixture |

## Risks and recovery
- Failure mode, mitigation, and verification
- Data or configuration recovery where applicable

## Open questions and assumptions
- Decision, owner, and impact
- Interpretation and what would confirm it
- State explicitly when no blocking choice remains

## Review and handoff
- Files and declarations included in approval
- Conditions required before implementation
- Build order and verification commands
```

## Review for implementability

- Each proposed task has an owner in the code or a defined investigation.
- Every material statement about current behavior has a source or observation.
- Expectations are copied faithfully and map to observable results.
- Each procedure names concrete setup, inputs, commands or steps, and expected outcomes.
- Performance checks name the workload and threshold when intent supplies one.
- Accessibility or subjective checks name the human reviewer and acceptance criteria.
- Potential migration work includes old and new data cases.
- The implementation sequence identifies prerequisites.
- The plan distinguishes requirements from proposed engineering choices.
- No unresolved decision is disguised as a task to pick an option.

## Examples and blocks

| Item | Good | Bad |
| --- | --- | --- |
| Task | Apply local title filtering before rendering, then verify cleared queries restore the list | Implement search |
| Evidence | Seed two titles and show the expected match with network disabled | Run some tests |
| Risk | If stored titles are missing, keep entries visible until a filter is applied | There may be issues |
| Assumption | Existing query API does not cache errors, confirm in the named module | Assume errors are handled |

If a production dependency cannot be inspected, plan a limited investigation and label it.
When two designs satisfy intent but change user experience or data exposure, send the choice to the developer.
When an existing approved plan needs edits, surface the diff and require fresh approval.
Keep changes to plan files distinct from changes to intent or implementation.
Use `/nth-new` for missing authority and `/nth-kit` for material evidence gaps.

## Approval handoff

1. Show the plan path, intent IDs, and short explanation of scope.
2. Highlight open questions and proposed interpretations.
3. Run `nth status <change>` for the actual approval status.
4. Ask the developer to review and run `nth approve <change> --scope @strategy.filter_saved`, substituting the exact ID.
5. Wait for explicit developer action before handing off implementation.
6. Hand off to `/nth-build` with the exact change name, plan path, strategy IDs, and first verification command.

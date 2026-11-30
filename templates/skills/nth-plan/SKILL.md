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

1. Run `hit check` and record diagnostics that affect the selected change.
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
14. Review the existing approval with `hit status <change>` before replacing a plan.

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

Use these seven numbered sections in `nth/output/changes/<change>/plan.md`.
Keep the narrative in plain English. Put verified paths and IDs under References.
Adapt the title, wording, and diagram to the actual change.

```markdown
# Design Document — Filter saved articles

## 1. Objective

Help readers find saved articles by title while offline. This change covers the saved list. Synchronization and full-text search are outside its scope.

## 2. Architecture

    Search field → SavedList → Title filter ← Local saved articles
                     ↓
               Matches or empty message

Keep the filtering function in `src/saved/filter.js` and its caller in `src/saved/SavedList.js`. Cover the entry point in `test/saved-list.test.js`.

## 3. Component Design

### 3.1 Title filter

**File:** `src/saved/filter.js`

Accept saved article records and a query string. Trim whitespace, match titles without regard to case, and return matching records in their original order. An empty query returns all records.

### 3.2 Saved list

**File:** `src/saved/SavedList.js`

Pass the query to the filter and render its output. Show “No saved articles match” when a nonempty query has no matches.

## 4. Design Decisions

| Decision | Reason |
| --- | --- |
| Use articles already on the device | Searching must work offline. |
| Reuse the existing list controls | The interaction stays familiar. |

## 5. Implementation Plan

1. Implement and export the title filter in `src/saved/filter.js`.
2. Connect the search field and render matching or empty results in `src/saved/SavedList.js`.
3. Add matching, no-result, clear-query, and offline tests in `test/saved-list.test.js`.

## 6. Verification

| Test | Expected result |
| --- | --- |
| Search for “garden” with “Garden notes” saved and the network disabled | The matching article appears with no network dependency. |
| Search for an absent title | The empty-result message appears. |
| Clear the search field or enter only whitespace | The original list and order are restored. |

## 7. References

### Intent Files

- `nth/main.nth` — `@goal.find_articles`, `@problem.large_library`
- `nth/intents/search.nth` — `@strategy.filter_saved`, `@expect.filter_saved.matches`

### Related Files

- `src/saved/SavedList.js`
- `test/saved-list.test.js`

### External References

None for this change.
```

The sample paths and IDs belong to the example. Replace them with values verified in the current workspace. Use inline code for a real path or a working relative Markdown link.

On regeneration, compare the prior document. Refresh at least one presentation detail, such as the objective wording, diagram layout, or component explanation. Keep the seven headings and preserve the requirements, scope, decisions, and expected outcomes unless the developer changed them. Share the diff and tell the developer to approve the new document before the approval-gated build or test proceeds.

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

## Before sharing the document

Confirm that all seven numbered sections are present in order.
Verify every Intent Files entry against the current `.nth` source.
Cite real declaration IDs and named expectation IDs that belong to the cited file.
Summarize intent in your own words without copying complete declarations.
Check that decisions reflect real requirements or preferences.
Match each applicable requirement and expectation to a check in Verification.
Use concrete files in implementation steps and references.
Run `hit check` before handing off the plan.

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
3. Run `hit status <change>` for the actual approval status.
4. Ask the developer to review and run `hit approve <change> --scope @strategy.filter_saved`, substituting the exact ID.
5. Wait for explicit developer action before handing off implementation.
6. Hand off to `/nth-build` with the exact change name, plan path, strategy IDs, and first verification command.

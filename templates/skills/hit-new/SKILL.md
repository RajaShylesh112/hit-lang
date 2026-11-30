---
name: hit-new
description: Help the developer form goals, identify problems, and compare strategies in native HIT.
---
# hit-new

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

Turn a request into a readable, human-owned intent draft.
Express the outcome, current gap, chosen response, constraints, and observable checks.
Keep the draft small enough for the developer to review as a whole.

## Preconditions

- Identify the product, users, and current behavior.
- Identify the existing goal or establish that this is new intent.
- Confirm whether the developer requested file edits or discussion only.
- Find relevant constraints and source material.
- Identify decisions the developer has already made.
- Identify decisions explicitly delegated to implementation.

## Discover the relevant scope

1. Locate the main declaration and related files.
2. Use search terms that reflect user outcomes and current project vocabulary.
3. Read matching `goal`, `problem`, and `strategy` blocks.
4. Follow parent references to the governing intent.
5. Read explicit dependencies and cross-cutting constraints.
6. Check relevant kit entries with `hit_knowledge`.
7. Run `hit check` before editing and retain the baseline.
8. Identify existing validation issues in the requested scope.
9. Separate the current implementation from the desired future behavior.
10. Identify privacy, accessibility, and operational constraints relevant to the request.
11. Review adjacent strategies for overlapping ownership.
12. Decide whether the change fits in the existing declaration or needs a new draft.

## Shape the draft

1. Write the goal as a user or system outcome.
2. Name the affected user, process, or operational boundary.
3. State the observable problem and its trigger.
4. Record the relevant current conditions with evidence.
5. Ask questions only where answers change the strategy or checks.
6. Offer a small number of credible alternatives.
7. Explain a concrete consequence of each alternative.
8. Delegate routine implementation choices only when asked.
9. Preserve an unresolved choice in a `select` block.
10. After the developer chooses, record the chosen response and reason.
11. Use `must:` for requirements that constrain acceptable outcomes.
12. Use `prefer:` for trade-offs within those requirements.
13. Use `why:` to explain the context behind the decision.
14. Use `expect:` to state an observable outcome.
15. Add stable bracketed IDs when evidence needs to attach to expectations.
16. Keep significant architecture and product choices explicit.
17. Write draft prose in chat when file edits lack authorization.
18. Make only the authorized edits when permission is explicit.

## Native intent example

In this example the developer chose local filtering.
Place related declarations together while they are small.

```hit
goal find_articles {
    why: Readers need to find saved material quickly;

    problem large_library {
        why: Readers currently scan the full saved list;

        strategy filter_saved {
            must: Keep saved articles available offline;
            prefer: Reuse the current saved list interface;
            expect: [matches] Searching for an exact saved title shows that title;
            expect: [empty] Searching for an absent title shows an empty result;
        }
    }
}
```

For an independently maintained file, keep the parent explicit.

```hit
strategy filter_saved (@problem.large_library) {
    must: Keep saved articles available offline;
    expect: [matches] Searching for an exact saved title shows that title;
}
```

Use one representation for a declaration.
Verify the exact parent ID and uniqueness before splitting.
A standalone declaration may remain a draft while its place in the workspace is decided.

## Open-choice example

Keep alternatives concrete enough to discuss.

```hit
problem slow_lookup {
    why: Readers cannot find saved material quickly;
    select {
        Filter the current list on the device;
        Search a server-side index;
    }
}
```

Explain offline access and privacy implications outside this block.
The developer's choice determines which strategy to write.
Remove or revise an open choice only when the decision is authorized.
A remaining open choice blocks approval.

## Draft review template

Use this structure to show the developer what needs review.

```markdown
# Intent draft review

## Request and scope
- User and outcome
- Workspace and affected file paths

## Existing declarations
- Relevant IDs and inherited constraints

## Proposed edits
- Goal
- Problem and observed gap
- Strategy and why it was selected
- Expectations and observable conditions

## Human decisions
- Decided items and rationale
- Open choices, alternatives, and consequences
- Explicitly delegated decisions

## Validation
- Command, exit status, and diagnostics
- Relevant MCP IDs and constraints

## Handoff
- Exact strategy ID
- Files to read
- Outstanding questions affecting planning
```

## Validate the result

1. Review the change diff against the user request.
2. Check that declaration names remain stable unless a rename was requested.
3. Check that each expectation has a testable outcome.
4. Check that each explicit tag is unique for its owning declaration.
5. Run `hit check` against the workspace.
6. If authorized, format only changed files with `hit check <file> --fix`.
7. Run the workspace check again after formatting.
8. Use MCP to confirm the intended strategy and constraints are discoverable.
9. Present relevant diagnostics with filenames.
10. Separate pre-existing issues from errors introduced by the draft.
11. Call out unresolved choices even when validation exits successfully.
12. Present the diff or draft and wait for review where required.

## Good and bad examples

| Topic | Good | Bad |
| --- | --- | --- |
| Goal | Let readers find a saved article while offline | Build a new index |
| Problem | A long list forces title-by-title scanning | Search is terrible |
| Requirement | Preserve local access after disconnecting | Use the newest framework |
| Preference | Reuse the existing list UI where possible | Pretend a preference is mandatory |
| Expectation | Querying an absent title shows the empty result | Search should work well |
| Human choice | Ask about device versus server trade-offs | Select the cheaper strategy silently |

## Stop and hand off

Stop when the problem is speculative and materially changes the strategy.
Stop when a new security or privacy choice lacks a decision.
Stop when existing intent conflicts and the developer has not prioritized it.
If context is incomplete, return a draft with open questions.
Use `/hit-kit` for the precise evidence gap when research would resolve it.
Use `/hit-plan` with the selected strategy ID, exact paths, inherited constraints, and checks.
Tell the planner which choices remain open and which decisions were delegated.
A completed draft is ready for planning when relevant choices are settled and workspace checks support that handoff.

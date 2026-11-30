---
name: hit-kit
description: Research a domain, compare possibilities, and document evidence for a human decision.
---
# hit-kit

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

Build a research artifact that lets the developer understand a domain and make a specific decision.
Make each topic understandable by reading its diagram and caption first.
Use the supporting text for trade-offs, limitations, and source detail.

## Preconditions

- Obtain the developer's question or the exact product decision it serves.
- Identify the relevant domain, problem, or strategy.
- Establish the context in which the comparison applies.
- Confirm the audience and any requirements for sources or presentation.
- Identify existing topics that cover the same subject.
- Check which claims require primary sources or a local experiment.

## Research workflow

1. Restate the decision in a single question.
2. Identify the actors and affected system boundary.
3. List the inputs, outputs, dependencies, and data ownership.
4. Mark known facts from repository source.
5. Mark claims that require external verification.
6. Find primary documentation, specifications, or measurements for those claims.
7. Record the version or conditions that affect each claim.
8. Separate direct observation, source claims, inference, and unresolved questions.
9. Compare alternatives using the same criteria.
10. Include failure paths that would change the decision.
11. Stop exploring branches that have no effect on the decision.
12. Update an existing topic if its heading and purpose match.
13. Keep the heading stable when existing intent references it.
14. Create a new heading when the question or boundary is genuinely distinct.
15. Run `hit check` and use `hit_knowledge` to verify the topic ID.
16. Report any facts you could not verify and their consequences.

## Draw the topic first

1. Choose one question the centerpiece diagram should answer.
2. Draw the smallest boundary that still answers the question.
3. Name each block with its responsibility.
4. Mark inputs on the arrows entering that boundary.
5. Mark outputs on the arrows leaving it.
6. Identify external dependencies with separate blocks.
7. Label an important storage, request, or data flow with its payload.
8. Draw a visible failure path when it changes the decision.
9. Label any relationship that is hypothetical.
10. Write a single-sentence caption explaining what a reader should notice.
11. Put that caption immediately below the block diagram.
12. Add a sequence or activity diagram for significant ordered interactions.
13. Add a state diagram for meaningful lifecycle transitions.
14. Mark alternate and error branches in the supplemental diagram.
15. Check the diagram against the cited behavior and terminology.
16. Use an ASCII version when the target reader has no diagram renderer.

## Markdown topic template

Save this style of topic at `hit/kits/storage.md`.
Replace example components to match the actual system and supported behavior.
Use one level-two heading per referenceable topic.

~~~~markdown
# Browser storage

## Local storage

### Description

During startup, the reader loads preferences saved by the same origin.

### Block diagram

```plantuml
@startuml
actor Reader
rectangle "Browser origin" {
  component "Reading app" as App
  database "Local storage" as Store
}
Reader --> App : Open reader
App --> Store : Read theme key
Store --> App : Theme string or missing value
App --> Reader : Render theme
@enduml
```

The app crosses the storage boundary once to load the preference and owns the fallback.

### Explanation

- Input: a theme key and the current browser origin.
- Output: a theme string or a missing value.
- Dependency: access to the browser Web Storage API.
- Trade-off: this design is simple for preferences but does not sync across devices.
- Unknown: verify the behavior in the project's supported private browsing modes.

```plantuml
@startuml
actor Reader
participant "Reading app" as App
participant "Local storage" as Store
Reader -> App : Open reader
App -> Store : getItem("theme")
alt value available
  Store --> App : theme string
  App --> Reader : Render saved theme
else missing or inaccessible
  App --> Reader : Render default theme
end
@enduml
```

### Sources

- API behavior and exceptions. [MDN Window.localStorage](https://developer.mozilla.org/en-US/docs/Web/API/Window/localStorage)
- Missing-key behavior. [MDN Storage.getItem](https://developer.mozilla.org/en-US/docs/Web/API/Storage/getItem)
~~~~

The reference is `@kit.storage.Local_storage`.
Use the filename for the domain and verify the emitted topic ID through MCP.
Keep linked sources beside or directly below the claims they support.

## CSV for independent options

Save a table such as `hit/kits/options.csv` when each column is its own choice.

```csv
Storage,Presentation
Local storage,Compact
IndexedDB,Expanded
```

Each column is a decision dimension.
Cells on the same row do not imply compatibility or preference.
Use a separate Markdown topic for compatibility rules and conflicting combinations.
Quote values that contain commas using standard CSV quoting.
Check headers and values through MCP discovery before publishing references.

## HTML presentation option

Use `presentation.html` next to this skill as the starting point for an HTML request.
Save a self-contained deck to `hit/kits/<topic>.html`.
Edit the `kit-data` JSON and preserve the surrounding controls and styling.
Give the deck a specific title and a decision-focused subtitle.
Populate exactly eight pages in this order.

1. Framing.
2. Current reality.
3. Problem.
4. Constraints.
5. Options.
6. Trade-offs.
7. Verification.
8. Sources and the next decision.

Keep boxed controls, keyboard navigation, and reduced-motion support.
Choose lime, cyan, pink, violet, amber, mint, coral, or blue.
Use a different accent from the most recent presentation when known.
Put links in the sources array and put diagrams in the diagram field.
Escape literal less-than characters as `\u003c` in the embedded JSON.
Open the deck and test its first and last page if browser access is available.
Use a Markdown or CSV companion when `.hit` needs a referenceable topic.

## Examples, stopping, and handoff

| Situation | Good | Bad |
| --- | --- | --- |
| Introducing storage | Draw the origin boundary and label the read result | Describe a list of APIs with no relationships |
| Comparing latency | Cite the measured environment and method | Claim universal speed from one local run |
| Uncertain browser behavior | Label uncertainty and name a test | Report the behavior as established |
| Changing a linked topic | Preserve its heading and update its evidence | Rename the heading and leave references dangling |

Stop before selecting a strategy, changing intent, or presenting unsupported claims as settled.
If sources disagree, document the versions and conditions rather than merging them into one claim.
If a link cannot be reached, state what is unverified and use alternative evidence when available.
Use `hit init --migrate` only for an authorized conversion of an older workspace.
Hand off to `/hit-new` with the question, kit path, exact IDs, alternatives, and remaining human decisions.
Hand off to `/hit-plan` only when a strategy is already selected in intent.

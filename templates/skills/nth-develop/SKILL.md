---
name: nth-develop
description: Carry a requested follow-up change from intent through design, code, and tests.
---
# nth-develop

Use this skill for a concrete change to an existing implementation. A direct request to make that change authorizes edits to the relevant intent, design, code, and tests within the requested scope. A request for advice or a proposal calls for discussion or planning. Use `/nth-new` and `/nth-plan` when there is no initial implementation.

Run the full loop in the same session. A direct request through this skill supplies authority for the scoped implementation. Leave recorded approval to the developer. Do not run `hit approve`, manufacture approval records, or perform deployments under this authority. The standalone `/nth-build` approval gate still applies when that skill is invoked separately.

## 1. Sync intent

- Find the workspace root and read applicable repository instructions.
- Read the user's request, `nth/main.nth`, relevant files under `nth/intents/`, and the code and tests behind the affected behavior.
- Identify the exact behavior that changes and the constraints, expectations, and existing behavior that still apply.
- Edit the smallest relevant portion of intent. Preserve existing language, parent links, references, and stable expectation tags where their meaning still applies. Record the changed outcome in observable terms.
- Resolve routine implementation details from existing conventions. Ask only when a consequential ambiguity or conflicting requirement prevents a faithful change. Give the developer the concrete conflict and the decision needed. Preserve unrelated intent and choices.

## 2. Validate

- Run `hit check` from the workspace root. Use `hit check <file> --fix` on an edited intent file when formatting needs correction, then rerun the workspace check.
- Resolve errors introduced by the change. Report pre-existing issues separately and avoid unrelated edits.
- Inspect diagnostics even when the command exits successfully. A relevant open choice requires a developer decision. An unrelated warning can be reported without stopping the iteration.

## 3. Update the design and implement it

- Write or update `nth/output/changes/<change>/plan.md` for this iteration. Use the seven-section Design Document template from the sibling `nth-plan` skill. Use the References section for verified intent IDs and leave approval commands out of the narrative. Follow the plan skill’s regeneration guidance.
- Reuse the plan for the current iteration. When an older change is already approved, keep its plan as a historical record and use a new change name for the follow-up.
- Describe the goal, requirements, behavior, ordered file-level work, and acceptance checks in plain English. Ground the design in actual files and test entry points.
- Implement the documented behavior and every planned test immediately. Keep the diff within the request. Keep optional trace links in code comments and test names.
- If the proposed implementation proves infeasible, first check whether existing code supports an equivalent implementation of the same requested behavior. Update the current iteration's design to document a routine implementation correction before coding it. If the correction would change a requirement or force a new consequential decision, stop and explain the conflict.

## 4. Verify and report

- Run the relevant tests while developing, then run the project's test suite and `hit check`. Record exact commands, exit status, failures, and any unavailable prerequisites.
- Write `nth/output/changes/<change>/verification.md` using the sibling `nth-test` report template. Compare expected and observed behavior. Label tests that could not run Pending or Blocked.
- Report changes to intent, design, implementation, and tests, and link to the verification report. Include unresolved issues or failed checks. Never rewrite an expectation to turn a failure into a pass.

## Example

For “after clearing the search field, restore all saved articles,” update the saved-list expectation, check the intent, document clearing behavior and the relevant component and test paths, implement the change, and test it. If the request instead conflicts with a requirement to keep a search active across navigation, ask which behavior should govern before changing that requirement.

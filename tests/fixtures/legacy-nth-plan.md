---
name: nth-plan
description: Draft an implementation plan from NTH intent for human approval.
---

# NTH plan

Use the project root and scope supplied by the developer. Read repository instructions and existing NTH files before acting. If scope or approval is unclear, ask and report what is unresolved. Only write the files required by this workflow and explicitly authorized by the developer. Run `nth validate` to check syntax. For a project-local CLI install, use `npm exec --no -- nth validate`. Approval, interpretation and evidence evaluation in these workflows require human and agent judgment.

Run nth-review first. Map each proposed change and check to its authoring file and expectation. Surface open decisions and produce an inspectable plan in chat or a user-approved file under `.nth/changes/`. Ask the human to approve this specific plan. Continue with nth-build after explicit approval.

Prepare a JSON proposal with summary, tasks and unresolved, then submit with `nth plan <scope> <proposal.json>`. Ask the human to review and run `nth approve <scope>` themselves.

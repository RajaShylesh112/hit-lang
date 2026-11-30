---
name: hit-plan
description: Draft an implementation plan from HIT intent for human approval.
---

# HIT plan

Use the project root and scope supplied by the developer. Read repository instructions and existing HIT files before acting. If scope or approval is unclear, ask and report what is unresolved. Only write the files required by this workflow and explicitly authorized by the developer. Run `hit validate` to check syntax. For a project-local CLI install, use `npm exec --no -- hit validate`. Approval, interpretation and evidence evaluation in these workflows require human and agent judgment.

Run hit-review first. Map each proposed change and check to its authoring file and expectation. Surface open decisions and produce an inspectable plan in chat or a user-approved file under `.hit/changes/`. Ask the human to approve this specific plan. Continue with hit-build after explicit approval.

Prepare a JSON proposal with summary, tasks and unresolved, then submit with `hit plan <scope> <proposal.json>`. Ask the human to review and run `hit approve <scope>` themselves.

---
name: nth-plan
description: Compile selected intentions into one reviewable implementation plan.
---
# nth-plan

Run nth check and read the selected .nth files or use nth_query over MCP. Read inherited constraints, explicit dependencies, relevant knowledge, and existing code. Flag semantic ambiguities as interpretations. Block planning for implementation when required choices or authority are unresolved. Ask for decisions and record any explicit delegation.

Write nth/output/changes/<change>/plan.md with the authorizing intentions, proposed changes, inherited constraints, affected components, implementation tasks, unresolved choices, and a verification procedure for each expectation. Mark assumptions and AI interpretation as such. Use actual source locations. Keep the plan compact and leave source intent and implementation untouched.

Show the plan to the human. Ask them to run nth approve <change> --scope @strategy.name only when they accept the exact plan and intent. Never run approval on their behalf or treat a draft as permission. Approval becomes stale if the plan or workspace intent changes.

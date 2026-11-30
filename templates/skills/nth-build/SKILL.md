---
name: nth-build
description: Implement an explicitly approved NTH plan within its scope.
---
# nth-build

Identify the named change and run nth status --require-approval <change>. Stop on a nonzero exit. Read the approved plan and the relevant .nth files and constraints. Keep .nth files and the approved plan unchanged during implementation. If new product, architecture, privacy, or security decisions arise, pause and ask. Make routine implementation choices only within the approved scope.

Implement in the existing architecture. Run targeted checks before claiming completion. Add nth:implements or nth:verifies annotations only at useful implementation and test locations for tagged expectations, using full IDs such as @expect.search.latency. Run nth check. Report files changed, checks run, deviations, and tasks left open. Do not deploy or approve changes on the developer’s behalf.

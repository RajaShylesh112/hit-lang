---
name: nth-test
description: Compare approved NTH expectations with reproducible evidence.
---
# nth-test

Run nth status --require-approval <change> for the named plan. Review implementation independently of the original plan interpretation. Choose evidence appropriate to each expectation: reproducible tests for behavior, measurements under stated conditions for performance, and human evaluation for subjective outcomes. A second AI opinion or an annotation alone does not establish a pass.

Import tagged automated test results with nth check --tap <report>. For manual checks, write observations in nth/output/changes/<change>/verification.md. For each expectation include the intended outcome, observed result, method, evidence, and pass, fail, blocked, or pending status. Give commands, test locations, conditions, and relevant limitations. Route failures back to the goal, problem, strategy, implementation, or expectation according to the cause. Never edit intent to turn a failing result into a pass. Ask for human acceptance before marking the change accepted.

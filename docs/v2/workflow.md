# From intent to checks

| Skill | Use it to |
| --- | --- |
| `/hit-kit` | Research a domain, problem, or strategy |
| `/hit-new` | Draft or revise your intent |
| `/hit-plan` | Propose work for your approval |
| `/hit-build` | Implement an approved plan |
| `/hit-test` | Run checks and report what happened |
| `/hit-develop` | Carry a requested follow-up from intent through design, code, and tests |

Codex uses the same six names prefixed with `$`.

## Approve what you want to build

After writing the [reading-list intent](syntax.md), ask `/hit-plan Plan the save-link change`. Read `hit/output/changes/save-link/plan.md` and confirm what it addresses.

The design covers objective, architecture, component design, design decisions, implementation, verification, and references. The reference section connects the design to actual intent files and IDs. Regenerating a plan can refresh wording or diagrams. An approved plan needs fresh approval after its contents change.

```cmd
hit approve save-link --scope @strategy.save_link
```

The saved approval includes the plan, strategy, and relevant parent intent. Editing those inputs requires approval again. Edits to unrelated intent leave a scoped approval current. To approve a whole workspace, omit `--scope`.

## Build and check the result

Ask `/hit-build Implement the approved save-link change`, then `/hit-test Check that saved links survive a reload`. The test skill runs available checks and records outcomes in `verification.md` beside the plan. Something that hasn’t been measured stays pending. Run `hit status save-link` to see the current approval and any imported test results.

Add plain source comments if you want your editor to jump back to an expectation:

```javascript
// hit:implements @expect.save_link.reload
// hit:verifies @expect.save_link.reload
```

Place the first comment above the relevant implementation and the second above its test. `hit check` catches dangling expectation IDs. Go to Definition opens the expectation from a comment in VS Code.

## Develop a follow-up change

Once a working implementation exists, ask `/hit-develop Restore the full saved list when the search field is cleared` (or use `$hit-develop` in Codex). Your direct request authorizes the scoped change. The skill updates `.hit`, runs `hit check`, writes a concise design, implements it, and runs the project test suite. It asks for a decision when an ambiguity or conflicting requirement affects the result. You still own recorded approvals.

## Optional CI setup

For a TAP runner, include `[hit:@expect.save_link.reload]` in the test name and add its `hit:verifies` comment. CI can run `hit check --tap report.tap` after the test reporter writes a complete TAP file. Preserve the runner’s exit status. The import records the reports from the test run under the current approval, including skipped checks. For manual checks, use the verification report.

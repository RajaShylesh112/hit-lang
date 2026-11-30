# NTH in five minutes

NTH keeps four things close together: intent, choices, plans, and checks.

```cmd
npm install -g nth-intent
nth init
```

Run the commands from your project folder with Node.js 20 or later. The wizard installs the editor skills you choose and can install the matching VS Code extension. Open `nth/main.nth`. Use `nth/intents/` for additional intent files and `nth/kits/` for research. Setup creates both folders.

1. [Write intent](syntax.md). Describe the goal, the problem, and the strategy. Use `select` while a choice is open.
2. [Make a plan](workflow.md). Ask `/nth-plan` to propose a change and review the plan.
3. **Approve and build.** Run `nth approve <change>`, then ask `/nth-build` to implement the approved plan.
4. **Check the result.** Ask `/nth-test` to run checks, then use `nth status` to review the results.

Use [knowledge kits](kits.md) when a decision needs research. Learn how to move an existing workspace or refresh your editor in [Setup and tools](tools.md).

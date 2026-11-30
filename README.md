# HIT

<img src="docs/v2/assets/hit-logo.png" alt="HIT logo" width="96" height="96">

Write what you want to build, decide what’s still open, approve a plan, and check what happened. Your intent lives in native `.hit` files.

```cmd
npm install -g hit-intent
hit init
```

[Read the HIT documentation](https://hit-lang.readthedocs.io/).

Open `hit/main.hit`. Run `hit check` while you write, `hit approve <change>` after reading the plan, and `hit status` to see what’s approved and checked.

| Guide | Start here |
| --- | --- |
| [Five-minute syntax tutorial](docs/v2/syntax.md) | Write your first goal, problem, and strategy |
| [Plan, approve, build, and check](docs/v2/workflow.md) | Use the editor skills for initial builds and follow-up changes |
| [Knowledge and HTML presentation kits](docs/v2/kits.md) | Research a topic, compare options, or make an eight-page deck |
| [Setup, upgrades, and editor help](docs/v2/tools.md) | Upgrade an older project or refresh the VS Code extension |

Requires Node.js 20 or later. HIT 1.0 includes a bundled VS Code extension and local MCP support. HIT uses `.hit` files, the `hit/` workspace directory, and `/hit-*` editor skills. Run `hit update` to refresh the skills in an initialized HIT workspace.

Run `npm run build` and `npm test` to check a contribution. See [contributing](CONTRIBUTING.md).

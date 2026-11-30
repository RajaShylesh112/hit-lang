# Setup and tools

| Command | Use it to |
| --- | --- |
| `hit init` | Create or refresh a project and its editor skills |
| `hit update` | Refresh an installed workspace using its saved editor choices |
| `hit check` | Check intent, open choices, and linked source comments |
| `hit approve <change>` | Record approval for a plan you reviewed |
| `hit status [change]` | Inspect choices, approval, and available test results |

Run `hit init "Describe the change"` to create a starter goal from a title. Run `hit check --fix` to fix indentation.

## Install or refresh HIT Language in your editor

HIT bundles the language extension. Run `hit init` or `hit update` in an interactive terminal. At **Install HIT Language in**, use Space to select any combination of Antigravity, Cursor, and VS Code. Clear all three to skip the extension. HIT saves the selection for the next update.

For a one-time choice without the wizard, run:

```cmd
npm install -g hit-intent
hit update --yes --editor antigravity
```

Use `hit init` instead of `hit update` for a new project. Other targets are `--editor cursor` and `--editor vscode`. Reload the editor window after installation. If HIT cannot verify the installation through the editor’s CLI, choose **Extensions → Install from VSIX** in that editor and select the printed file. On newer Antigravity IDE installations, HIT looks for `antigravity-ide` as well as the older `antigravity` launcher. For a named editor profile, use that profile’s Extensions panel if the CLI installed the extension into a different profile.

## Upgrade a V1 or alpha workspace

Run `hit init --migrate` from an existing workspace. It converts older blocks, operators, and XML kit imports. It retains the V1 source files and original XML kits on disk. Use `hit/main.hit` for the new intent. Review the converted prose before approving a plan.

If editor skills still look old, reopen the project root and start a fresh chat after `hit update`. Antigravity and Codex share the six skills in `.agents/skills/`. Cursor, Claude Code, and Copilot get the same names under their own editor folders.

## Local MCP for editors

An MCP client can launch the local stdio server with:

```json
{
  "mcpServers": {
    "hit": {
      "command": "npx",
      "args": ["-y", "hit-intent", "mcp", "--workspace", "/path/to/project"]
    }
  }
}
```

Use `hit_status` to list every declared intent and kit ID, or `hit_search` to find matching declarations, expectations, and knowledge topics. `hit_query` reads intent and accepts an optional approximate `budget`. `hit_check`, `hit_status`, and `hit_knowledge` report checks, approvals, and kit entries. The server reads your workspace locally.

# Setup and tools

| Command | Use it to |
| --- | --- |
| `hit init` | Create or refresh a project and its editor skills |
| `hit update` | Refresh an installed workspace using its saved editor choices |
| `hit check` | Check intent, open choices, and linked source comments |
| `hit approve <change>` | Record approval for a plan you reviewed |
| `hit status [change]` | Inspect choices, approval, and available test results |

Run `hit init "Describe the change"` to create a starter goal from a title. Run `hit check --fix` to fix indentation.

## Install or refresh HIT Language in VS Code

The npm package bundles HIT Language. Setup installs it into VS Code when it finds the editor. Run these from your project folder to explicitly install or refresh it:

```cmd
npm install -g hit-intent
hit --version
hit init --yes --vscode
```

If HIT cannot locate VS Code, open **Extensions → Install from VSIX** and select the file printed by setup. Check that both the CLI and extension report the same release version. Run **Developer: Reload Window** in VS Code and reopen `hit/main.hit`. The stable release includes the updated compiler in the VSIX. If the terminal finds an older install, use `where hit` to see which launcher runs first.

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

# Setup and tools

| Command | Use it to |
| --- | --- |
| `hit init` | Create or refresh a project and its editor skills |
| `hit update` | Refresh an installed workspace using its saved editor choices |
| `hit check` | Check intent, open choices, and linked source comments |
| `hit approve <change>` | Record approval for a plan you reviewed |
| `hit status [change]` | Inspect choices, approval, and available test results |

Run `hit init "Describe the change"` to create a starter goal from a title. Run `hit check --fix` to fix indentation.

## Refresh VS Code on Windows

If `problem` or `strategy` shows **Expected goal, flow, feature or #include**, run these from the project folder in Command Prompt:

```cmd
npm install -g hit-intent
hit --version
hit init --yes --vscode
```

Check that both the CLI and extension report the same release version. Run **Developer: Reload Window** in VS Code and reopen `nth/main.nth`. The stable release includes the updated compiler in the VSIX. If the terminal finds an older install, use `where hit` to see which launcher runs first.

## Upgrade a V1 or alpha workspace

Run `hit init --migrate` from an existing workspace. It converts older blocks, operators, and XML kit imports. It retains the V1 source files and original XML kits on disk. Use `nth/main.nth` for the new intent. Review the converted prose before approving a plan.

If editor skills still look old, reopen the project root and start a fresh chat after `hit update`. Antigravity and Codex share the six skills in `.agents/skills/`. Cursor, Claude Code, and Copilot get the same names under their own editor folders.

## Local MCP for editors

An MCP client can launch the local stdio server with:

```json
{
  "mcpServers": {
    "nth": {
      "command": "npx",
      "args": ["-y", "hit-intent", "mcp", "--workspace", "/path/to/project"]
    }
  }
}
```

Use `nth_status` to list every declared intent and kit ID, or `nth_search` to find matching declarations, expectations, and knowledge topics. `nth_query` reads intent and accepts an optional approximate `budget`. `nth_check`, `nth_status`, and `nth_knowledge` report checks, approvals, and kit entries. The server reads your workspace locally.

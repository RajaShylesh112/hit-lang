# NTH 0.1.0 — Intent programming language

**Think freely. Compile deliberately.** NTH sits between vague prompts and manually authored specifications. A small C-inspired skeleton expresses goals, experiences, choices, constraints and expectations; CSV pickers and XML explanations expand the human's ability to form intent. Coding agents implement only approved decisions.

## Local installation
Requires Node.js 20+. No runtime npm dependencies. NTH is licensed under MIT. Registry publication is tracked in the release status.

```sh
npm test
npm pack
npm install -g ./nth-lang-compiler-0.1.0.tgz
cd /path/to/your/project
nth init
nth check
nth status
```

Use `npm install -g` only if you want the global command; a local prefix or `npm exec --package=... -- nth` also works. `nth update` preserves existing intent, context, config and customized managed files. `nth fmt` formats structure. `nth check --context nth/plan/main.nth` produces the agent's machine-readable context; `nth check --ast file.nth` parses a standalone file.

## Workspace
Only two immediate directories under `nth/`: `plan/` (human intent + kits) and `dev/` (compiled blueprints, changes/archive, compiler contracts, standards, project context/config). Codex discovers five skills in `.agents/skills/`; the installer appends a managed section to AGENTS.md without overwriting existing instructions.

```c
feature display {
    Make the display readable outdoors;
    why: People use it in sunlight;
    prefer: Matte finish;
    must: Preserve contrast;
    expect: Users can read text outdoors;
}
```

Use `$nth-kit` for domain knowledge, `$nth-intent` for scaffolding and reasoning assistance, `$nth-compile` to generate proposals/specs/design/tasks, `$nth-apply` to build approved changes, `$nth-verify` to evaluate expectations and archive accepted changes. Codex (or a compatible agent executing the instructions) is required for semantic compilation; the CLI does not call a model. No agent approval records are created by the deterministic CLI.

See [language reference](standard/language.md), [grammar](standard/grammar.ebnf), [release guide](docs/release.md) and [workflow](docs/workflow.md). The preserved legacy RELAY project under examples/legacy is historical, not a valid 0.1 language program. `examples/notes` is a 0.1 fixture. The editor extension uses the same parser source.

## Development
`npm run build` copies the shared compiler modules byte-for-byte into `extensions/vscode/core`. `npm test` runs conformance and installer tests. `npm run pack:extension` uses the official Microsoft vsce tool when available. No VS Code install is needed to use the CLI.

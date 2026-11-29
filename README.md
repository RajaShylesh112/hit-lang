# NTH Language

NTH is an intent language. In `.nth` files, you describe what software should do, which constraints it must respect, and how to recognize a successful result. The CLI parses that intent, validates its structure and references, and gives your coding agent structured context. Your application code still runs in its own language.

## Project home

This is the primary repository for NTH Language, its compiler, and its VS Code extension. Open issues and pull requests here. The earlier NTH CLI and agent integration experiments are preserved on the [archive branch](https://github.com/RajaShylesh112/nth-lang/tree/archive/nth). Their original downloads are listed under legacy tags in [Releases](https://github.com/RajaShylesh112/nth-lang/releases).

## Install v0.1.0

Requires Node.js 20 or later. Install the compiler from the public GitHub release. On Windows, use the same commands with `npm.cmd` and `nth.cmd`. The npm registry and VS Code Marketplace listings are pending. [Release assets](https://github.com/RajaShylesh112/nth-lang/releases/tag/v0.1.0)

```sh
npm install -g https://github.com/RajaShylesh112/nth-lang/releases/download/v0.1.0/nth-lang-compiler-0.1.0.tgz
nth --version
```

If npm reports that `nth.cmd` already exists, uninstall the earlier NTH CLI packages first, then rerun the install command above. This affects the global CLI only.

```cmd
npm.cmd uninstall -g nth-intent nth
```

For VS Code, download **nth-language-0.1.0.vsix** and choose **Extensions → Install from VSIX…**. The extension adds syntax highlighting, diagnostics, formatting, kit completion, hover help, and go-to-definition. [Download the VSIX](https://github.com/RajaShylesh112/nth-lang/releases/download/v0.1.0/nth-language-0.1.0.vsix)

## Write your first NTH project

Open a terminal in the project where you want to work. Run:

```sh
nth init
```

Start with the outcome in `nth/plan/main.nth`:

```nth
goal main {
    Help people keep track of articles they want to read;
    why: Bookmarks are easy to lose across tabs;
    must: Keep saved titles on the local device;
    expect: A saved title is still listed after reopening the app;
}
```

When you need more detail, describe the interaction in `nth/plan/save/main.nth`:

```nth
flow save {
    Enter a title -> Save it -> Show it in the list;
    expect: A successful save shows the title immediately;
}
```

Put a specific behavior in `nth/plan/save/normalize.nth`:

```nth
feature normalize {
    Trim leading and trailing whitespace from the title;
    must: Preserve whitespace inside the title;
    prefer: Show a message when the title is empty;
    expect: Saving a title padded with spaces shows the trimmed title;
}
```

Each statement ends with a semicolon. Use `must:` for requirements, `prefer:` for trade-offs, and `expect:` for observable results. An action's feature inherits the goal and flow context.

## Check and use the intent

```sh
nth check
nth fmt --check
nth check --context nth/plan/save/normalize.nth
nth status
```

`nth check` reports syntax, scope, import, and reference errors. `nth fmt --check` checks formatting and `nth fmt` applies it. `nth check --context` prints the parsed feature and relevant context as JSON. To parse a single file outside a workspace, use `nth check --ast path/to/file.nth`.

The CLI handles deterministic checks. Semantic compilation runs through your coding agent:

1. Open the initialized project in Codex. Ask **“Use `$nth-compile` on `nth/plan/save/normalize.nth`.”**
2. Review the proposal, design, and task list created under `nth/dev/changes/`. Approve the change before asking `$nth-apply` to implement it in the project's application language.
3. Ask `$nth-verify` to check the implementation against your `must:` and `expect:` statements. Use `nth status` to review task progress and stale approvals.

Use `$nth-intent` when the goal or behavior is unclear. Use `$nth-kit` to explore options with CSV pickers and XML explanations. Declare the choices you make in the `.nth` source. The five skills are installed under `.agents/skills/`.

## Go further

Read the [language reference](standard/language.md) and [formal grammar](standard/grammar.ebnf) for `if`, `else`, `select`, `using`, priority, and kit references. The [notes example](examples/notes) shows imports and kit-backed choices. The [agent workflow](docs/workflow.md) explains approval, implementation, and verification.

For development, `npm run build` copies the shared compiler into the VS Code extension, `npm test` runs the automated suite, and `npm run pack:extension` builds the VSIX. See [Contributing](CONTRIBUTING.md) and the [release guide](docs/release.md).

<div align="center">

<pre>
███╗   ██╗████████╗██╗  ██╗
████╗  ██║╚══██╔══╝██║  ██║
██╔██╗ ██║   ██║   ███████║
██║╚██╗██║   ██║   ██╔══██║
██║ ╚████║   ██║   ██║  ██║
╚═╝  ╚═══╝   ╚═╝   ╚═╝  ╚═╝
</pre>

<h1>N-Dimensional Thought Harness</h1>

<strong>A programming language for things that don't exist yet.</strong>

<p><a href="#quick-start">Quick start</a> · <a href="standard/language.md">Language reference</a> · <a href="https://github.com/RajaShylesh112/nth-lang/releases/latest">Latest release</a></p>

</div>

## What is NTH?

Prompts are too vague. Specs can be tedious. AI is increasingly good at building things, and deciding what to build should still be human.

NTH (pronounced *enth*) is an experimental language and framework for **Intent-Driven Development (IDD)**. Write the outcome you want, the choices you’ve made, and the evidence that would tell you it worked. Your coding agent can use that intent to propose a change and implement it in your project’s application language.

```text
    PROMPTS              NTH               SPECS
       │                  │                   │
       ●──────────────────●───────────────────●
    Too vague      Structured freedom     Too tedious
```

Every invention starts in an imaginary n-dimensional space of possibilities. A decision rules some out and reveals others. Is that actual mathematics? No. Does it sound cool? Yes.

## Quick start

**Windows Command Prompt** · Node.js 20+. Open Command Prompt in the folder you will open in your editor. Run each line separately.

```cmd
npm.cmd install --prefix "%LOCALAPPDATA%\NTH\workflow-0.1.0" --no-save --no-audit --no-fund "https://github.com/RajaShylesh112/nth-lang/releases/download/v0.1.0-workflow/nth-intent-0.1.0.tgz"
set "PATH=%LOCALAPPDATA%\NTH\workflow-0.1.0\node_modules\.bin;%PATH%"
nth.cmd setup --yes --compiler-only --tools antigravity
nth.cmd status
```

The direct release download avoids the npm registry tarball lookup and the separate prefix avoids collisions with earlier global installs. Use the same terminal for NTH commands, or repeat the PATH line in a new terminal. Choose `--tools codex`, `cursor`, `claude`, `github-copilot`, `agents`, or a comma-separated list to match the tools you use. `--tools all` sets up every supported integration. For VS Code with Copilot and NTH syntax support, replace `--compiler-only --tools antigravity` with `--vscode --tools github-copilot`. Run `nth setup` without flags for the interactive wizard.

**macOS or Linux** · Run these from your project in a POSIX shell:

```sh
npm install --prefix "$HOME/.local/share/nth/workflow-0.1.0" --no-save --no-audit --no-fund "https://github.com/RajaShylesh112/nth-lang/releases/download/v0.1.0-workflow/nth-intent-0.1.0.tgz"
export PATH="$HOME/.local/share/nth/workflow-0.1.0/node_modules/.bin:$PATH"
nth setup
```

Open the same project folder in your editor and start a fresh chat. If the editor's terminal cannot find `nth`, add the same PATH entry in that terminal or launch the editor from the terminal you configured. [Release downloads](https://github.com/RajaShylesh112/nth-lang/releases/tag/v0.1.0-workflow)

### Optional editor highlighting

For VS Code, download the VSIX and select **Extensions → ⋯ → Install from VSIX…**. Open a file ending in `.nth`. If the language indicator shows Plain Text or another language, click it and choose **NTH**. Syntax highlighting also works in Restricted Mode. From any terminal, run `nth check --tokens nth/plan/main.nth` to see the keywords and symbols the parser detects. The extension highlights contextual keywords and syntax and adds diagnostics, formatting, kit completion, hover help, and go-to-definition. The terminal compiler works with any editor. [Download the VSIX](https://github.com/RajaShylesh112/nth-lang/releases/download/v0.1.0-workflow/nth-language-0.1.0.vsix)

## Hello, intention.

Open `nth/plan/main.nth` and start with an outcome.

```nth
goal main {
    Make saved articles easy to find;

    why: Bookmarks get lost across tabs;

    must: Keep saved titles on the local device;

    expect: A saved title is still listed after reopening the app;
}
```

Eleven keywords. Freestyle expressions. A formal grammar. Your brain is still a required dependency.

Once you have a corresponding `flow find` in `nth/plan/find/main.nth`, you can add `nth/plan/find/search.nth`:

```nth
feature search {
    using (Spotlight) {
        Adopt its instant search experience;
    }

    Speed > Customisability;

    if (Internet is unavailable) {
        Search locally;
    }
    else {
        Include remote results;
    }

    expect: Results appear within 200 ms;
}
```

Use `nth check --context nth/plan/find/search.nth` to see that feature and its inherited context as JSON. The parser and structural validator are deterministic. Semantic compilation runs through your coding agent. [Language reference](standard/language.md) · [Formal grammar](standard/grammar.ebnf) · [Complete display example](examples/display) · [Working notes example](examples/notes)

## The idea

```text
  WHERE  ── Where is something missing?
    │
   WHAT  ── What should exist?          ◄──┐
    │                                      │
   HOW   ── How should it exist?       ◄─┐ │
    │                                    │ │
  BUILD                                  │ │
    │                                    │ │
  VERIFY ── What did we get wrong? ───────┴─┘
```

CSV kits expose possibilities. XML kits explain them. You make the decisions.

**Knowledge → Intention → Implementation → Reality.**

## The workspace

```text
nth/
├── plan/
│   ├── main.nth
│   ├── kits/
│   │   ├── possibilities.csv
│   │   └── knowledge.xml
│   └── <action>/
│       ├── main.nth
│       └── <feature>.nth
└── dev/
    ├── blueprints/
    ├── changes/
    ├── compiler/
    ├── standards/
    ├── context.md
    └── config.yaml
```

Write intent in `plan/`. Review proposals, implementation tasks, and verification evidence in `dev/`. The two directories live alongside your existing application code.

## The toolchain

Run `/nth-start` in Antigravity, Cursor, Claude Code, or Copilot chat in VS Code. In Codex, invoke the corresponding `$nth-*` skill. These are editor chat actions. Use `nth check`, `nth fmt`, and `nth status` in the terminal.

| Chat command | Codex skill | What happens |
| --- | --- | --- |
| `/nth-start` | `$nth-intent` | Read the starter goal and check the workspace |
| `/nth-kit` | `$nth-kit` | Give the agent a domain and ask for a CSV or XML knowledge kit |
| `/nth-new` | `$nth-intent` | Scaffold a goal, flow, or feature you name |
| `/nth-plan` | `$nth-compile` | Draft proposal, specs, design, and tasks for your review |
| `/nth-build` | `$nth-apply` | Implement the named change after explicit approval |
| `/nth-diff` | `$nth-verify` | Compare the implementation diff with intent |
| `/nth-test` | `$nth-verify` | Run project checks and record evidence |
| `/nth-sync` | `$nth-verify` | Check drift and archive after you explicitly accept the change |

For a first run, start with `/nth-start`, edit `nth/plan/main.nth`, then use `/nth-plan`. Use `/nth-kit` when you want to research options and `/nth-new` when you want to split out a goal, flow, or feature. Review and approve the plan before building. Check the diff and test evidence before accepting the change. [Agent workflow](docs/workflow.md)

### Start over with a clean skill menu

From your project, run `nth setup --clean-skills`. It asks before moving existing `nth-*` skills and slash commands from the project and your user profile into `.nth-skill-backups`. Use `nth setup --clean-skills --yes` to confirm without a prompt. Then restart the editor and run `nth setup` in the project to reinstall the selected editor integrations. Your intent and development files stay in place.

For a conservative update, `nth update --prune-legacy` removes only retired files that match a shipped version and keeps customized files.

## Standing on the shoulders of giants

Inspired by [OpenSpec](https://github.com/Fission-AI/OpenSpec) and [Superpowers](https://github.com/obra/superpowers). The earlier NTH CLI experiments and downloads are preserved in this project’s history. [Archive branch](https://github.com/RajaShylesh112/nth-lang/tree/archive/nth) · [Legacy releases](https://github.com/RajaShylesh112/nth-lang/releases)

## Contributing

Break the parser. Challenge the philosophy. Build something weird.

Run `npm run build` and `npm test` to check a source change. Use `npm run pack:extension` to build the VSIX. [Contributing](CONTRIBUTING.md) · [Release guide](docs/release.md)

<div align="center">

<pre>
 ∞
 │
NTH
 │
 1
</pre>

<strong>Think freely. Compile deliberately.</strong>

</div>

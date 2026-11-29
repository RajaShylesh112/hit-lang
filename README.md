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

### Windows · Antigravity

Install Node.js 20 or newer. Open **Command Prompt** in the project folder you will open in Antigravity. Run each line separately and wait for it to finish before running the next.

```cmd
npm.cmd install --prefix "%LOCALAPPDATA%\NTH\workflow-0.1.0" --no-save --no-audit --no-fund "https://github.com/RajaShylesh112/nth-lang/releases/download/v0.1.0-workflow/nth-intent-0.1.0.tgz"
"%LOCALAPPDATA%\NTH\workflow-0.1.0\node_modules\.bin\nth.cmd" setup --yes --compiler-only --tools antigravity
for %N in (start diff sync) do @if exist ".agent\workflows\nth-%N.md" del /q ".agent\workflows\nth-%N.md"
dir /b ".agent\workflows\nth-*.md"
```

The download installs the compiler. Setup creates `nth/plan/main.nth`, project templates, and the Antigravity integration. The third line permanently removes the three extra shortcuts shipped by this release. On a clean project the last line lists **build, kit, new, plan, and test**. If an older install still adds entries, use [Uninstall on Windows](#uninstall-on-windows), then run setup again.

Reopen the same project folder in Antigravity and start a fresh chat. Use `/nth-kit` to research a domain or `/nth-new` to scaffold intent. Once your intent is ready, use `/nth-plan`, approve the plan, then use `/nth-build` and `/nth-test`.

### Other editors

Replace `antigravity` with `codex`, `cursor`, `claude`, `github-copilot`, or `agents`. Omit the Antigravity-specific `for` and `dir` lines. For VS Code with Copilot and NTH syntax highlighting, use `--vscode --tools github-copilot` in place of `--compiler-only --tools antigravity` and make sure `code` is on PATH. Run `nth setup` without flags for the interactive wizard.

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

### Uninstall on Windows

Close your editors. Open **PowerShell** in a project that used NTH. The first block permanently removes NTH tools, editor entries, and previous NTH backups in that project and your Windows profile.

```powershell
npm.cmd uninstall -g nth-intent nth @nth-lang/compiler
if (Get-Command code -ErrorAction SilentlyContinue) {
    if ((code --list-extensions) -contains 'nth-lang.nth-language') {
        code --uninstall-extension nth-lang.nth-language
    }
}

$folders = @(
    '.agents/skills', '.agent/skills', '.claude/skills', '.cursor/skills',
    '.github/skills', '.copilot/skills', '.agents/plugins/nth/skills',
    '.agent/workflows', '.agents/workflows', '.github/prompts',
    '.claude/commands', '.cursor/commands',
    '.gemini/config/skills', '.gemini/antigravity/skills',
    '.gemini/config/workflows', '.gemini/antigravity/global_workflows',
    '.gemini/config/plugins/nth/skills'
)
foreach ($root in @((Get-Location).Path, $HOME) | Select-Object -Unique) {
    foreach ($relative in $folders) {
        $folder = Join-Path $root $relative
        if (Test-Path -LiteralPath $folder -PathType Container) {
            Get-ChildItem -LiteralPath $folder -Filter 'nth-*' -Force |
                Where-Object { $_.Name -match '^nth-[\w-]+(?:\.prompt)?(?:\.md)?$' } |
                Remove-Item -Recurse -Force
        }
    }
    foreach ($relative in @('.claude/commands/nth', '.agents/plugins/nth', '.gemini/config/plugins/nth', '.nth-skill-backups')) {
        $item = Join-Path $root $relative
        if (Test-Path -LiteralPath $item) { Remove-Item -LiteralPath $item -Recurse -Force }
    }
}
foreach ($relative in @('workflow-0.1.0', 'nth-intent')) {
    $item = Join-Path $env:LOCALAPPDATA "NTH/$relative"
    if (Test-Path -LiteralPath $item) { Remove-Item -LiteralPath $item -Recurse -Force }
}
where.exe nth
```

If `where.exe nth` still lists a launcher, check the listed path before deleting it. If `code` is unavailable, uninstall **NTH Language** from the VS Code Extensions panel. Repeat the project cleanup from any other project where you used NTH.

For a full project purge, delete the generated `nth/` folder inside each project. It contains your intent, kits, and change history. Remove the NTH section between the `NTH:BEGIN` and `NTH:END` marker comments in `AGENTS.md`. Delete any NTH installers, tarballs, VSIX files, or source checkouts you saved separately.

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

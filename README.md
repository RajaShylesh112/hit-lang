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

**Windows Command Prompt** · Node.js 20+. Run this from your project. It installs the maintained `nth-intent` npm package into an isolated directory, then opens the setup wizard.

```cmd
npm.cmd install --prefix "%LOCALAPPDATA%\NTH\nth-intent\0.1.0" --no-save nth-intent@0.1.0 && set "PATH=%LOCALAPPDATA%\NTH\nth-intent\0.1.0\node_modules\.bin;%PATH%" && nth.cmd setup
```

The wizard confirms the project path, initializes or updates the project, installs the five skills, and checks the intent. If `code` is on PATH, it offers to download and verify the matching VSIX before installing it. Use `nth setup --compiler-only` for any other editor, or `nth setup --yes --compiler-only` for unattended setup. In a new Command Prompt, run `set "PATH=%LOCALAPPDATA%\NTH\nth-intent\0.1.0\node_modules\.bin;%PATH%"` to use this version.

**macOS or Linux** · Run this from your project in a POSIX shell:

```sh
npm install --prefix "$HOME/.local/share/nth/nth-intent/0.1.0" --no-save nth-intent@0.1.0 && export PATH="$HOME/.local/share/nth/nth-intent/0.1.0/node_modules/.bin:$PATH" && nth setup
```

The GitHub release also provides a compiler tarball and VSIX for direct installation. [Release downloads](https://github.com/RajaShylesh112/nth-lang/releases/tag/v0.1.0-unified)

### Optional editor highlighting

For VS Code, download the VSIX and select **Extensions → ⋯ → Install from VSIX…**. Open a file ending in `.nth`. If the language indicator shows Plain Text or another language, click it and choose **NTH**. Syntax highlighting also works in Restricted Mode. From any terminal, run `nth check --tokens nth/plan/main.nth` to see the keywords and symbols the parser detects. The extension highlights contextual keywords and syntax and adds diagnostics, formatting, kit completion, hover help, and go-to-definition. The terminal compiler works with any editor. [Download the VSIX](https://github.com/RajaShylesh112/nth-lang/releases/download/v0.1.0-unified/nth-language-0.1.0.vsix)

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

`nth init` installs these skills under `.agents/skills/` for Codex. Open a fresh Codex chat in the project to use them.

| Skill | Purpose |
| --- | --- |
| `$nth-kit` | Research options and write CSV/XML knowledge kits |
| `$nth-intent` | Turn an idea into goals, flows, and features |
| `$nth-compile` | Draft a proposal, specs, design, and tasks from intent |
| `$nth-apply` | Implement a change after you approve it |
| `$nth-verify` | Check the implementation against your expectations |

Start by asking Codex to **use `$nth-compile` on `nth/plan/main.nth`**. Review the change in `nth/dev/changes/` before applying it. For other editors or agents, the terminal checks still run and the skill instructions are available as Markdown. [Agent workflow](docs/workflow.md)

### Start over with a clean skill menu

From your project, run `nth setup --clean-skills`. It asks before moving existing `nth-*` skills and slash commands from the project and your user profile into `.nth-skill-backups`. Use `nth setup --clean-skills --yes` to confirm without a prompt. Then restart the editor and run `nth setup` in the project to install the five current skills. Your intent and development files stay in place.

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

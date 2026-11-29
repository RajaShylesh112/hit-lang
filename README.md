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

**Windows Command Prompt** · Node.js 20+ and VS Code’s `code` command on PATH. Open Command Prompt **in the project folder you want to initialize**, then paste this entire line.

```cmd
npm.cmd install --prefix "%LOCALAPPDATA%\NTH\v0.1.0" --no-save https://github.com/RajaShylesh112/nth-lang/releases/download/v0.1.0/nth-lang-compiler-0.1.0.tgz && curl.exe -fL "https://github.com/RajaShylesh112/nth-lang/releases/download/v0.1.0/nth-language-0.1.0.vsix" -o "%TEMP%\nth-language-0.1.0.vsix" && code --install-extension "%TEMP%\nth-language-0.1.0.vsix" && "%LOCALAPPDATA%\NTH\v0.1.0\node_modules\.bin\nth.cmd" init && "%LOCALAPPDATA%\NTH\v0.1.0\node_modules\.bin\nth.cmd" check && set "PATH=%LOCALAPPDATA%\NTH\v0.1.0\node_modules\.bin;%PATH%" && code .
```

This installs the **compiler**, installs the **VS Code extension directly from GitHub**, initializes the **workspace and five agent skills**, checks the starter intent, and opens your project. The VS Code extension and compiler are available as release downloads. [Release assets](https://github.com/RajaShylesh112/nth-lang/releases/tag/v0.1.0)

The Windows command installs v0.1.0 under `%LOCALAPPDATA%\NTH\v0.1.0` and uses that copy directly. Existing global `nth.cmd` launchers stay in place. In a new Command Prompt, prepend the v0.1.0 directory to PATH before using the short `nth.cmd` command:

```cmd
set "PATH=%LOCALAPPDATA%\NTH\v0.1.0\node_modules\.bin;%PATH%"
nth.cmd --version
```

If `code` is unavailable, install the downloaded VSIX from **Extensions → ⋯ → Install from VSIX…**. Then use the PATH commands above and run `nth.cmd init` and `nth.cmd check` in your project. If an already-running VS Code instance still uses an earlier CLI, close it and launch `code .` from the prepared Command Prompt. [Download the VSIX](https://github.com/RajaShylesh112/nth-lang/releases/download/v0.1.0/nth-language-0.1.0.vsix)

### Use any editor

With the compiler installed, edit `.nth` files in any text editor and run `nth check`, `nth fmt --check`, and `nth status` from the terminal. The VSIX adds NTH highlighting, inline diagnostics, formatting, kit completion, hover help, and go-to-definition. The CLI and agent workflow work independently of it.

On macOS or Linux, use `npm install -g https://github.com/RajaShylesh112/nth-lang/releases/download/v0.1.0/nth-lang-compiler-0.1.0.tgz`, then run `nth init` and `nth check` in your project. You can install the same VSIX through the VS Code UI.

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

Use `nth check --context nth/plan/find/search.nth` to see that feature and its inherited context as JSON. The parser and structural validator are deterministic. Semantic compilation runs through your coding agent. [Language reference](standard/language.md) · [Formal grammar](standard/grammar.ebnf) · [Working notes example](examples/notes)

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

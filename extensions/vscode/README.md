# HIT Language

<img src="assets/hit-logo.png" alt="HIT logo" width="96" height="96">

Recognises `.nth` files, highlights contextual syntax, validates files using the shared compiler, formats structure, shows declarations and folds, suggests imported CSV values, and explains values with imported Markdown topics. Import targets support Go to Definition. Workspace files must be trusted and local or remote filesystem-backed. No AI calls, no code generation and no network access from this extension. The six editor skills are installed by the HIT CLI.

The default VS Code file icon theme shows the HIT logo on `.nth` files in the Explorer and editor tabs. Third-party icon themes can override the icon.

Install the local VSIX via Extensions → Install from VSIX. For development, run `node scripts/build.cjs` from the repository root, then open this directory in VS Code and press F5. Marketplace publisher and license are pending owner confirmation.

In an NTH workspace, use Go to Definition on an ID in an nth:implements or nth:verifies comment to open its expectation.

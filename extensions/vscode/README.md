# NTH Language (experimental)
Recognises `.nth` files, highlights contextual syntax, validates files using the shared compiler, formats structure, shows declarations and folds, suggests imported CSV values, and explains values with imported Markdown topics. Import targets support Go to Definition. Workspace files must be trusted and local or remote filesystem-backed. No AI calls, no code generation and no network access from this extension. The five Codex skills are installed by the separate NTH CLI.

Install the local VSIX via Extensions → Install from VSIX. For development, run `node scripts/build.cjs` from the repository root, then open this directory in VS Code and press F5. Marketplace publisher and license are pending owner confirmation.

In an NTH workspace, use Go to Definition on an ID in an nth:implements or nth:verifies comment to open its expectation.

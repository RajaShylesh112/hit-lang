# Release and extension development

## Before any public release
Release the matching compiler and extension versions from `RajaShylesh112/hit-lang` under MIT. The npm package is `hit-intent` and the Marketplace extension is `hit-lang.hit-language`. Confirm registry ownership and trusted publishing setup before dispatching either publication target.

```sh
npm view hit-intent version
npm whoami
npm test
npm pack --dry-run
npm pack
npm run pack:extension
```

Run `node scripts/install-smoke.cjs` after `npm pack`. Packing builds and bundles the VSIX, and the smoke test verifies that setup passes the bundled file to the VS Code CLI. Install the VSIX in a disposable VS Code profile: `code --install-extension path/to/file.vsix`. Open a sample `.hit`, confirm language mode, highlighting, malformed source diagnostics, completion, hover, formatter, folding and navigation. The official host integration suite is under extensions/vscode/test and CI downloads a VS Code test host. A mock API test is not equivalent to a real editor run.

After approval and successful release checks: `npm login`, `npm publish --access public`. Create the publisher on Marketplace, configure authentication and run `vsce publish` in the extension directory. Prefer trusted/short-lived release credentials when supported. Never commit tokens. Publish GitHub Releases with the tarball, VSIX, checksums and release notes. The CI and release.yml workflows only build artifacts. The separate publish.yml workflow is manually dispatched and requires registry configuration as documented below.

## Later standalone executable
Use Node SEA (single executable applications), bundling the CLI and embedding templates into assets or resolving them relative to the executable. Test per platform; code signing and notarization as appropriate. No standalone binary is shipped by this version. Semantic compile still needs an AI agent.

## Primary documentation
- https://code.visualstudio.com/api/language-extensions/syntax-highlight-guide
- https://code.visualstudio.com/api/language-extensions/language-server-extension-guide
- https://code.visualstudio.com/api/working-with-extensions/publishing-extension
- https://docs.npmjs.com/creating-and-publishing-scoped-public-packages/
- https://nodejs.org/api/single-executable-applications.html
- https://github.com/Fission-AI/OpenSpec
- https://github.com/obra/superpowers

## Offline local package
`python3 scripts/pack-vsix-offline.py` creates a provisional OPC VSIX for evaluation if official vsce is unavailable. It validates archive contents and manifest references, not the Marketplace schema or a real VS Code installation. Prefer the official `npm run pack:extension` for release. TextMate highlighting is an editor grammar and may differ from the parser on unusual multiline or incomplete structural syntax; real-host tokenization still needs validation.

## Optional account-authorized publication workflow

`.github/workflows/publish.yml` is manually dispatched only, with separate npm and Marketplace targets. It checks local metadata, builds and tests the compiler, runs the real editor host suite, officially packages the VSIX, checksums the artifacts, and publishes only after the corresponding release job begins. The workflow uses OIDC rather than embedded tokens. It has not been executed on GitHub yet.

Configure GitHub environments `npm-release` and `marketplace-release` with required reviewers where available. These environment names alone do not enforce review. Restrict release access to trusted branches and repository maintainers. For npm, create or bootstrap the package if needed and configure its trusted publisher for the repository and `publish.yml`; permit direct publishing if appropriate. For Marketplace, register the publisher and configure its GitHub trusted publishing policy for `publish.yml`. See current provider documentation. No credentials should be pasted into chat or committed. Use workflow dispatch for one target at a time; retry only failed targets, because versioned releases cannot be assumed to be overwritable.

The metadata gate can be tested locally with `node scripts/release-check.cjs`; it is expected to fail while ownership/license metadata is missing. This gate checks configuration, not account ownership. OIDC is only available once the external providers and repository have been configured. The first npm publication may require an authenticated bootstrap on npm's side.

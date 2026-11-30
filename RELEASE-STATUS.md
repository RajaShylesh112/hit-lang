# HIT 0.5.4 release status

The compiler and VS Code extension are licensed under MIT. The GitHub release destination is `RajaShylesh112/hit-lang`.

- All 34 local automated tests passed.
- Packed CLI installation passed in an empty repository and in an unrelated existing repository.
- The official VS Code packaging command built the VSIX.
- The compiler command remains `hit` and source files use `.hit`.
- The npm package for this release is `hit-intent`. It bundles the VS Code VSIX and installs it from disk. The previously published `hit-intent@0.1.0` predates this change.
- Marketplace publication requires control of the `hit-lang` publisher.
- The manual registry workflow uses OIDC and contains no publishing credentials.

See GitHub Actions for the current cross-platform and VS Code host results.

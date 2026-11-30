# Research and presentation kits

Ask `/nth-kit` for help with a decision. Keep research in `nth/kits/`. Use Markdown for explanations and sources, and CSV for independent sets of options.

## Markdown and CSV

Save a Markdown kit as `nth/kits/storage.md`. Each level-two heading introduces a topic:

```markdown
# Browser storage

## Local storage

A browser API that stores strings for the current origin.

[Window.localStorage, MDN](https://developer.mozilla.org/en-US/docs/Web/API/Window/localStorage)
```

Reference that topic as `@kit.storage.Local_storage`. For a CSV kit, give each independent choice a named column on the first line. For example, `Storage,Presentation` can hold storage options and layout options.

## Eight-page HTML presentations

Ask for a presentation when you want to walk through the research with someone:

```text
/nth-kit Make an HTML presentation kit for the offline reading strategy. Compare the alternatives and cite sources.
```

The skill saves a standalone HTML deck under `nth/kits/`. Open it in a browser. Its eight boxed buttons jump to the framing, current reality, problem, constraints, options, trade-offs, verification, and sources. Use the arrow keys or the Previous and Next buttons. Each deck uses black and white with one neon accent, and the skill can pick a different accent for your next deck. Animations turn off when your system requests reduced motion.

[Open the example presentation](presentation.html)

Use the deck to discuss the decision, then record the choice in your `.nth` file. Use a Markdown or CSV kit for anything that needs a reference inside intent.

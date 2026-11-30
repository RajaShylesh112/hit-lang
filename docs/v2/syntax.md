# Five-minute syntax tutorial

A reading list gives us one goal, one problem, and one strategy. Run `hit init`, then replace the starter text in `hit/main.hit`:

```hit
goal reading_list {
    Help readers find articles they saved;
    why: Useful links get lost among open tabs;
    must: Keep saved links on this device;

    problem lost_links {
        Readers cannot find useful links after closing their tabs;

        strategy save_link {
            Save the title and URL;
            prefer: Keep saving to one action;
            expect: [reload] A saved link appears after reloading the app;
        }
    }
}
```

Write the outcome with `goal`, the gap with `problem`, and the chosen approach with `strategy`. Put statements in braces and end each statement with a semicolon. Nest related blocks in the same file. The optional label `[reload]` lets a test refer back to this expectation.

| Modifier | What to write |
| --- | --- |
| `why:` | Why the outcome matters |
| `must:` | A constraint that must hold |
| `prefer:` | A preference you can trade off |
| `expect:` | An outcome you can observe or test |

## Leave a choice open

Put this inside the strategy if you haven’t decided what to save:

```hit
select {
    Save the title and URL;
    Save the title, URL, and an offline copy;
}
```

Run `hit check` to see the open choice. Choose an option yourself, then replace the block with the decision. You can also use **HIT: Resolve Selection** in VS Code. Once the choice is resolved, reuse `why:` to record the reason.

## Split files only when you need to

For a larger project, move the strategy to `hit/intents/save.hit` and remove its original block. Give the new declaration a parent so it still addresses the same problem:

```hit
strategy save_link (@problem.lost_links) {
    Save the title and URL;
    expect: [reload] A saved link appears after reloading the app;
}
```

Run `hit check` to validate the file and links. Use `hit check --fix` to apply indentation. Continue with [planning and checks](workflow.md).

# Worked example: local notes

This example describes a notes app that saves nonempty notes on the device. It is a set of validated intent files you can use to plan an implementation. The browser app itself is outside the example.

## 1. Describe the user outcome

In `nth/plan/main.nth`, the goal sets the requirements inherited by the flow and feature.

```nth
#include "kits/notes.csv"
#include "kits/notes.md"
goal notes {
    Let people remember things without unnecessary steps;
    must: Keep notes private on the device;
    expect: A saved note can be found later;
}
```

The CSV enumerates storage, layout, and feedback choices in independent columns. The Markdown kit explains browser storage and links to sources. Both imports are visible to the child flow and feature.

## 2. Describe the user flow

In `nth/plan/remember/main.nth`, the flow names the steps and supplies behavior for an empty note.

```nth
flow remember {
    Type -> Review -> Save;
    if (The note is empty) {
        Explain that the note needs content;
    }
    else {
        Save the note locally;
    }
    expect: Saved notes are visible on reload;
}
```

## 3. Record a feature decision

In `nth/plan/remember/storage.nth`, the feature selects one option and records a trade-off.

```nth
feature storage {
    Use @notes.Storage.Local_storage;
    Simplicity > Customisability;
    must: Save nonempty notes only;
    expect: Reload preserves saved notes;
}
```

`@notes.Storage.Local_storage` references the `Storage` value in `notes.csv`. The imported Markdown topic gives the agent additional context. Before deploying this design, consider whether shared-device exposure or data loss is acceptable for the intended users.

## 4. Validate and review

Copy the example project files into a scratch folder or run these from `examples/notes` in the source checkout:

```text
nth check
nth check --context nth/plan/remember/storage.nth
```

The first command reports three intent files, two imported kits, and zero errors. The second shows the feature’s inherited goal and flow alongside the kits. It also gives a fingerprint that can help detect changes after plan approval.

Ask `/nth-plan Plan the notes storage feature`, review the proposed changes, and approve the scope before running `/nth-build`. Use `/nth-test` to collect evidence for these checks:

- Saving a nonempty note shows the note immediately.
- Reloading the page shows the saved note.
- Attempting to save an empty note shows feedback and creates no note.
- The implementation sends no note content to a server.

Run available tests and check the actual behavior. Record missing evidence in the review.

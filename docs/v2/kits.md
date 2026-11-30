# Research and presentation kits

Ask `/hit-kit` for help with a decision. Keep research in `hit/kits/`. Use Markdown for explanations and sources, and CSV for independent sets of options.

## Markdown and CSV

Start each topic with a brief description and a block diagram. Put a short caption directly below the diagram that explains the main takeaway. Show the system boundary, component responsibilities, inputs, outputs, and dependencies. Use PlantUML, Mermaid, or ASCII. For workflows involving multiple steps or actors, add a PlantUML sequence diagram under Explanation. Use a state or activity diagram when the important detail is a lifecycle transition or a branching process.

Save this example as `hit/kits/storage.md`. Each level-two heading introduces a referenceable topic.

~~~~markdown
# Browser storage

## Local storage

### Description

During startup, the reader loads preferences saved by the same origin.

### Block diagram

```plantuml
@startuml
actor Reader
rectangle "Browser origin" {
  component "Reading app" as App
  database "Local storage" as Store
}
Reader --> App : Open reader
App --> Store : Read theme key
Store --> App : Theme string or missing value
App --> Reader : Render theme
@enduml
```

The app crosses the storage boundary once to load the preference and owns the fallback.

### Explanation

- Input: a theme key and the current browser origin.
- Output: a theme string or a missing value.
- Dependency: access to the browser Web Storage API.
- Trade-off: this design is simple for preferences but does not sync across devices.
- Unknown: verify the behavior in the project's supported private browsing modes.

```plantuml
@startuml
actor Reader
participant "Reading app" as App
participant "Local storage" as Store
Reader -> App : Open reader
App -> Store : getItem("theme")
alt value available
  Store --> App : theme string
  App --> Reader : Render saved theme
else missing or inaccessible
  App --> Reader : Render default theme
end
@enduml
```

### Sources

- API behavior and exceptions. [MDN Window.localStorage](https://developer.mozilla.org/en-US/docs/Web/API/Window/localStorage)
- Missing-key behavior. [MDN Storage.getItem](https://developer.mozilla.org/en-US/docs/Web/API/Storage/getItem)
~~~~

The topic ID is `@kit.storage.Local_storage`. Use MCP's `hit_knowledge` to look it up. A renderer that supports PlantUML can turn the fenced source into a diagram. Include an ASCII block diagram when readers need the visual in a plain-text viewer.

For a CSV kit, give each independent choice a named column on the first line. For example, `Storage,Presentation` can hold storage options and layout options. Record rules about which options work together in a Markdown topic.

## Eight-page HTML presentations

Ask for a presentation when you want to walk through the research with someone:

```text
/hit-kit Make an HTML presentation kit for the offline reading strategy. Compare the alternatives and cite sources.
```

The skill saves a standalone HTML deck under `hit/kits/`. Open it in a browser. Its eight boxed buttons jump to the framing, current reality, problem, constraints, options, trade-offs, verification, and sources. Use the arrow keys or the Previous and Next buttons. Each deck uses black and white with one neon accent, and the skill can pick a different accent for your next deck. Animations turn off when your system requests reduced motion.

[View the example presentation source](https://github.com/RajaShylesh112/hit-lang/blob/main/templates/skills/hit-kit/presentation.html)

Use the deck to discuss the decision, then record the choice in your `.hit` file. Use a Markdown or CSV kit for anything that needs a reference inside intent.

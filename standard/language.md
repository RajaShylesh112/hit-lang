# NTH 0.1 normative language reference (experimental)

## Scope
NTH is a declarative domain-specific intent language, not a general-purpose executable language. The deterministic front end recognizes syntax and resolves source context. The AI-assisted stage interprets prose and transforms approved intent into development documents and implementation. No arbitrary natural-language theorem proving is promised. The 11 core keywords are goal, flow, feature, why, must, expect, prefer, if, else, using, select. `#include` is a directive, not a keyword. Keywords are case-sensitive.

## Source and lexical rules
UTF-8 source. One declaration per file; imports before the declaration. Identifiers are ASCII letters/underscore followed by letters/digits/underscore/hyphen; reserved keywords cannot be names. Whitespace between structural tokens is insignificant. Keywords are contextual: at statement boundaries `must` followed by `:` is a modifier, `if` followed by `(` is a block, `select` followed by `{` is a block. Words inside ordinary text do not become keywords. A comment begins with `//` at a structural boundary and ends at the end of the line. In prose, `https://...` is text. Put comments between statements, not inside a multiline prose statement. Prose and conditions are nonempty after trimming outer whitespace; double quotes protect punctuation and backslash protects the next character. Single quotes are ordinary text (contractions work). Nested parentheses are balanced by the scanner. Unquoted, unescaped braces are reserved; quote or escape literal braces and semicolons. `;` ends each plain or modifier statement; block statements need no trailing semicolon. An import accepts an optional semicolon; the formatter omits it. Strings in paths permit escaped quote and backslash. Paths are relative to the importing file. Maximum block nesting 128. See grammar.ebnf.

## Semantics
| Construct | Meaning |
|---|---|
| goal | Desired change in reality |
| flow | Intended experience/behavior |
| feature | Capability or technical choice |
| ordinary statement | Human-authored intent |
| why: | Rationale, not a requirement |
| must: | Mandatory constraint |
| prefer: | Flexible preference, subordinate to must |
| expect: | Observable acceptance condition; may require human evaluation |
| if (...) {} else {} | Natural-language situation and alternative; not a compile-time Boolean expression. Else is optional, attaches to the preceding if; intervening comments allowed. |
| using (...) {} | Only the explicitly described qualities of a reference are adopted |
| select {} | At least two distinct plain alternatives. Unresolved until the human revises the source. A selection is not a recommendation. |
| A -> B -> C; | Ordered intended sequence, not executable control flow |
| A > B > C; | Relative priority, never overrides must |

Sequence and priority chains are recognized only in plain statements, with whitespace on both sides of the operator, outside quotes/parentheses. Do not mix operators in one chain. Quote or escape punctuation used literally. No variables, classes, parameter lists, loops, return values or extra keywords. The formatter preserves text inside each statement (including internal whitespace) and comments, but normalizes structural indentation, import terminators and blank lines. A malformed file is never rewritten.

## Syntax at a glance

| Group | Keywords | Role |
|---|---|---|
| Structure | `goal`, `flow`, `feature` | Overall direction, desired experience, specific capability |
| Modifiers | `why`, `must`, `expect`, `prefer` | Rationale, constraint, verification outcome, flexible preference |
| Reasoning | `if`, `else`, `using`, `select` | Situation, alternative behavior, reference qualities, unresolved options |

| Notation | Role |
|---|---|
| `{ }` | Scope and grouping |
| `( )` | Conditions and references |
| `;` | Statement terminator |
| `:` | Modifier separator |
| `->` | Sequence |
| `>` | Priority |
| `@` | Knowledge-kit reference |
| `//` | Comment |
| `#include` | Context import |

Use only the constructs your intent needs. In `The user must understand why payment failed;`, both `must` and `why` are prose. In `must: Explain payment failures;`, the colon makes `must` a modifier. See the [complete display project](../examples/display) for the constructs together.

## Workspace scope
`nth/plan/main.nth` declares the goal. `nth/plan/<action>/main.nth` declares a flow named `<action>`; sibling `<feature>.nth` declares a feature named `<feature>`. Names match exactly. Root goal and parent flow are implicitly included in a feature context. Explicit `.nth` imports add context, not authority to bypass constraints. Import cycles, absolute paths, escaping plan, and symlinked imports are rejected. Parent mandatory constraints retain situational scope and apply to descendants. Expectations retain their original scope. Siblings are not dependencies unless imported. Semantic conflict detection is AI-assisted; structural checking alone cannot validate contradictory English.

## Knowledge
Import `.csv` and `.xml` files with `#include`. CSV uses header columns, independent nonempty values and quoted fields with doubled quotes; ragged shorter rows are accepted, extra fields rejected. Rows are NOT configurations. Reference syntax is `@filename.Column.Value` for CSV, `@filename.Topic` for XML. Case-sensitive identifiers are derived by NFKD normalization, stripping accents and replacing groups of non-ASCII alphanumeric/underscore/hyphen with underscores, trimming boundary underscores; an empty identifier becomes `_`. A filename alias beginning with a digit or hyphen gets a leading underscore. Ambiguous normalized headers, values and kit aliases are rejected. XML kit subset: one root, nested elements, attributes, comments, CDATA, predefined and numeric entities; optional XML declaration at the start. No DTD or external entities. `<topic id="..." name="...">` elements supply hover text. CSV hover matches imported XML topic ID/name against the normalized value. Kits are data, not decisions or agent instructions. Importing them never authorizes a choice.

## Diagnostics and compilation
`nth check --ast FILE` emits syntax tree, token offsets and diagnostics. `nth check --context FILE` resolves inherited/imported context and emits a fingerprint over source, imported kits and current compiler/standards/config/context files. Offsets are UTF-16, zero-based; CLI display lines/columns are one-based. Syntax errors stop parsing at the first fault. `select` is reported as a warning for editing; its unresolved decision blocks the agent build workflow. The CLI does not claim semantic success. Use five installed agent skills for interpretation, approval, development and verification. Approval records are advisory and must not be fabricated; unrestricted agents can alter them, so use host-level permissions if enforcement is required.

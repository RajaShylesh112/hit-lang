---
name: nth-kit
description: Research a domain, compare possibilities, and document evidence for a human decision.
---
# nth-kit

Start with the developer’s question and the relevant goal or problem. Map how the domain works today, where people encounter friction, and which existing products, mechanisms, or research might explain it. Explore possibilities recursively only where they influence the decision. Use focused retrieval and primary sources. Distinguish observed behavior, inference, and unknowns.

Write targeted Markdown knowledge under nth/kits. Use a level-two heading per topic and include description, a useful Mermaid or ASCII diagram, explanation, trade-offs, and linked sources. For independent choices, use one CSV column per decision dimension. Treat combinations and compatibility as a separate analysis. Use nth init --migrate to convert older XML kits.

Reuse and update existing topics when appropriate. Compare alternatives and identify gaps in feasibility or evidence. Never select a strategy or revise the developer’s intent without confirmation. Run nth check and report relevant kit references and open questions.

## HTML presentation option

If the developer asks for an HTML presentation on a domain, problem, or strategy, use presentation.html beside this skill as the template. Save a self-contained deck to nth/kits/<topic>.html. Keep the black-and-white box navigation, keyboard controls, and reduced-motion support. Change only the kit-data JSON. Set the title and subtitle for the request, and fill exactly eight pages: framing, current reality, problem, constraints, options, trade-offs, verification, and sources plus the next decision.

Pick a neon accent from lime, cyan, pink, violet, amber, mint, coral, and blue. Use a different accent from the most recently generated deck when it is known. Put links in the sources array, observations in body and points, and useful text diagrams in diagram. Escape literal less-than characters in JSON as \u003c before embedding it. Keep source claims and assumptions distinct. The deck is a presentation. Use Markdown or CSV when an intention needs a referenceable knowledge kit.

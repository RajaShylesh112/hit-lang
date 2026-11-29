# RELAY / NTH v0.3 — invention experiment

RELAY is a proposed action-first phone with pocket Core and detachable camera Pin. This repository is a complete *concept-stage* NTH example, not production phone firmware or a manufactured product. All six intent source functions are filled by the assistant as a one-off delegated inventor experiment. Four short keywords: goal, act, make, test. XML is supporting knowledge; CSV columns are independent pickers. Neither authorizes decisions.

## Run
- Open `build/src/index.html` in a browser (keep engine.js beside it). Choose an action, then confirm or discard. Look uses a simulated physical shutter/connection; it never accesses a camera. No dependencies/network. Session state only.
- `python3 compiler/compile.py` validates the structural syntax/imports, CSV shape, XML parsing, and cycles; emits review/compiled.md. It is not an AI compiler or a semantic verifier.
- `node tests/test_engine.js` runs the simulator acceptance tests.

## Read
- `intent/`: six filled NTH functions grouped by goal, act, make, test.
- `kit/`: four CSV picker files and five XML knowledge kits with source links and uncertainty.
- `compiler/`: five transformation rule contracts and structural validator.
- `build/docs/product.md`: product, architecture, trial, implementation plan.
- `build/docs/hardware.md`: dimensions, component placement, camera, battery, power and manufacturing gates.
- `build/docs/layout.svg`: editable conceptual layout (not CAD).
- `review/gaps.xml`: explicit gaps, `review/compiled.md`: source trace, `review/test-results.txt`: test execution results.

## Caveats
No industrial design, RF, cell, optical, thermal, real Android integration, secure pairing or market validation has been performed. Device name not trademark-checked. Code is a functional local interaction simulator, not production device software. The assistant generated all decisions for this experimental run; in ordinary NTH they belong to the developer. `core.rules` describes intended authority controls, not yet technically enforced beyond the small structural tool. No live calls, payments, camera, location or hardware operations.

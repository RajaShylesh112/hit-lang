# NTH structural compile

Semantic transformation: NOT RUN; manually authored outputs are not automatically approved.

## Source and revisions
### act experience()
`intent/act/main.nth` • `48590374a8d3`

Open a single action canvas with four verbs: Call, Go, Remember and Look. Accept typed requests; hardware voice is a future adapter. Call prepares a recipient and waits for explicit confirmation before handing off to the system dialer. Go shows the destination before opening a maps provider; if offline and no local map is available, explain that. Remember saves a local note only after confirmation. Look accepts a one-shot Pin or Core image only when the corresponding physical gate is open and a person presses Capture. Show the image for approval; allow discard or local save, never background recording. Always make the ordinary app drawer and emergency dialer available in the real device. The browser demo represents these actions with local simulations, never real calls or camera access.

### act privacy()
`intent/act/privacy.nth` • `28182c95d04a`

A locked Core cannot request new captures or approve actions. A disconnected Pin cannot capture. Closing its shutter, disconnecting, or locking cancels any unapproved Pin capture. Cancel discards drafts. No cloud calls or accounts in the demo. Users may clear saved notes and captures. The actual camera and microphone power gates must be electrical, not just icons; an active camera indicator must be hardwired to the camera supply.

### goal north()
`intent/goal/main.nth` • `1bfcc43fda02`

Replace application hunting with direct, deliberate actions. A person should reach communication, navigation, remembering and capturing without opening an app grid. Keep a full screen and ordinary apps available when precision matters. I want computing to retreat into the background without secretly observing people. The first users are mobile professionals and commuters; this is a hypothesis, not validated demand. Success means fewer deliberate interaction steps without lower task completion or trust.

### make hardware()
`intent/make/hardware.nth` • `23c7496464be`

Use a 132 by 68 by 13.2 mm Core, plus a 2.0 mm local rear camera bump. A 5.2 inch 2:1 OLED faces forward; a 3800 mAh nominal 3.85 V cell occupies the central rear region. Use a Snapdragon 8 Elite reference platform, 12 GB RAM, 256 GB UFS storage, 5G, Wi-Fi, Bluetooth and NFC. The top carries a 50 MP Sony LYTIA 700 class rear camera and 8 MP fixed-focus front camera. Put USB-C, speaker and haptics in the bottom region. A 48 by 28 by 14 mm detachable Pin contains an ESP32-S3 class controller, OV2640 class 2 MP JPEG camera, a 180 mAh cell, tactile capture and a mechanical privacy shutter. A rear external charging dock uses keyed magnets and protected pogo contacts; the Pin is not needed for emergency access. Component locations, thickness allowances and interfaces are in the mechanical document. All dimensions are unverified targets, not production CAD.

### make software()
`intent/make/software.nth` • `84397637f2f1`

Use AOSP and its normal application compatibility layer on the eventual Core. A local action broker holds an allowlist of verbs, creates an inspectable draft, and requires human approval before handing off to a provider. Use Android Keystore for production secrets and system dialer for calls and emergencies. Pin uses authenticated BLE control and a mutually authenticated Wi-Fi data channel for one-shot JPEGs; no streaming. Pairing and hardware transport need implementation and security review. The working prototype is a static browser application with a JavaScript state machine, simulated provider handoffs and session-local notes/capture tokens. Use a Python standard-library structural compiler to validate imports, XML, functions, and generate trace and source bundle; semantic AI transformation is a documented manual step in this release, not automated.

### test acceptance()
`intent/test/main.nth` • `676e04d5edc7`

In the demo, an unconfirmed call never creates a provider event; confirmation creates one simulated handoff. Offline navigation reports missing map availability. Notes require approval. Closed shutter, disconnected Pin and locked Core prevent Pin capture; closing the shutter or locking clears a pending capture. Discard never saves it. Unknown input must not execute an action. Clearing data removes saved items. On actual hardware, target at least 16 hours mixed use, 30 one-shot Pin captures per charge and a median 25 percent reduction in task steps against each participant's own phone without lower completion or trust. Test with 20 participants in a counterbalanced trial; compare call preparation, directions, note and capture. Test battery, RF, thermal, privacy gate, drop, fit and emergency access separately. No physical or market claims are accepted until measured.

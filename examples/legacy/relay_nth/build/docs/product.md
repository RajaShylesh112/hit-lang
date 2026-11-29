# RELAY — product and system definition

Goal: reduce deliberate app hunting without reducing completion, control or privacy. Initial segment: mobile professionals and commuters (untested). Differentiator: action canvas plus detachable one-shot sensory module; not a claim of novelty or patentability.

## Flow
1. Open Core or press Pin (future adapter). Choose Call, Go, Remember, Look, or type a supported command.
2. Broker validates action, lock, connection and shutter where relevant. Show draft and explicit confirm/discard.
3. Call opens system dialer, Go opens maps provider, Remember writes local note, Look previews one JPEG and saves only on approval. Unknown input cannot execute. Native apps are fallback; emergency access stays on Core.
4. Lock or close shutter/disconnect cancels pending capture. User can clear retained content. No background sensing.

## Architecture
Core AOSP launcher → local intent parser → allowlisted broker → confirmation UI → provider adapter (dialer/maps/local note/camera). Keystore and encrypted storage for production. Native Android apps remain available. Pin firmware → authenticated BLE commands → shutter/power gate → one JPEG → authenticated Wi-Fi transfer → Core preview. Dock only charges. No microphone on Pin; Core microphones and optional Bluetooth headset provide future voice input. No cloud model needed for the initial four verbs. Real provider permissions, OS HALs, firmware, secure pairing and offline map packs are unimplemented.

## Build order
1. Browser state machine (included); test interaction rules. 2. Android launcher on existing hardware, use system intents. 3. ESP32-S3 camera evaluation board and supplier-qualified battery, bench power and shutter tests. 4. Secure pairing and data adapter. 5. Professional mechanical/electrical design, EVT, DVT, certification and pilot. No direct jump to custom silicon.

## Trial
20 participants, randomize order of their current phone and RELAY prototype; same four tasks and destinations, measure step count, time, completion, self-reported trust and errors. Target median 25% fewer steps without lower completion/trust; report distribution, not only mean. Hardware targets in hardware.md. Market evidence remains absent.

Trace: goal/north; act/experience, act/privacy; make/software, make/hardware; test/acceptance.

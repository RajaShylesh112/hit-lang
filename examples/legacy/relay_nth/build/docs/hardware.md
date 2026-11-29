# RELAY mechanical and electrical concept — Rev A

All measurements are engineering targets, not verified part dimensions or production drawings. Coordinates in mm; divide by 25.4 for inches. Core origin at top-left of front view, x right, y down, z rearward from front glass. Rear positions are expressed in the same front-view coordinate frame (mirror x when viewing back). Boxes are allocation envelopes, not exact footprints. Local rear bump to z=15.2. No battery fabrication is specified; use qualified packs and professional engineering.

## Core envelope and materials
132 × 68 × 13.2 mm (5.20 × 2.68 × 0.52 in); bump 2 mm (0.08 in). Target mass 185 g, unverified. Aluminum midframe with polymer RF windows at ends, strengthened front glass, removable screwed rear composite cover with gasket. No IP rating claimed. OLED active area 59.1 × 118.2 mm, 5.2-inch diagonal, target 1080 × 2160, 60–120 Hz, centered x=4.45–63.55, y=6.9–125.1. Display cutout at x=34, y=10 for selfie lens; actual panel sourcing unresolved. Side action key at x=68, y=47–58; volume y=27–43; lock y=69–77. Left privacy slide y=30–43. Physical keys are proposed, not validated.

## Component envelope — front-coordinate rear plan
| Item | x range | y range | z range | Notes |
|---|---:|---:|---:|---|
| Glass/display/touch | 2–66 | 3–129 | 0–2.3 | display stack target; camera cutout |
| Midplate | 2–66 | 3–129 | 2.3–3.1 | local cutouts for cameras |
| Main PCB / shields | 4–64 | 5–30 | 3.1–8.3 | camera cutouts; SoC, RAM, UFS, PMIC and RF |
| Rear wide camera | 6–22 | 7–23 | 5.0–14.5 | 16×16×9.5 module reservation; local PCB cutout |
| Front camera | 29–39 | 5–15 | 0–5.5 | 10×10 envelope; midplate/PCB cutout |
| Flash | 24–28 | 8–13 | 9–12 | shielded from lens |
| Thermal spreader | 25–62 | 16–32 | 8.3–9.1 | isolated from battery; graphite to frame |
| Protected battery cell | 6.5–61.5 | 33–109 | 4.0–10.3 | 55×76×6.3; room above for swelling |
| Battery compartment | 5.5–62.5 | 32–111 | 3.1–11.3 | no screw or hard protrusion over cell |
| Flex/routing channel | 3–5 | 31–112 | 3.1–6 | no crossing battery face |
| Bottom PCB / USB-C | 24–44 | 114–130 | 3.1–9.4 | port centered at x=34, y=132 |
| Speaker enclosure | 6–22 | 114–128 | 3.1–9.5 | bottom acoustic outlet |
| Haptic actuator | 47–61 | 114–128 | 3.1–8.5 | bottom right |
| NFC coil / ferrite | 18–50 | 46–86 | 11.3–12.1 | over battery compartment, not cell compression |
| Dock contact / retention area | 20–48 | 81–129 | external z=13.2 | external 28×48 Pin sits vertically; no charging over NFC coil while in use; validate magnetic interference |
| Rear cover | 2–66 | 3–129 | 12.1–13.2 | local cutout/bump |

Antenna windows: top and bottom 4 mm strips and upper side frame; reserve nonmetal regions; antenna matching, SAR and cellular bands require RF engineer and modem reference design. PCB geometry is intentionally not a rectangle of copper: camera openings, RF keepouts, flex and shielding must be refined. Microphones at top and bottom edges, earpiece at top front. SIM/eSIM and GNSS platform integration required; emergency dialer independent of Pin. Charging target USB-C PD 20 W, pack-charge limits determined by supplier and thermal loop; no waterproof claim.

### Thickness budget at center (mm)
Glass/touch/OLED 2.3 + midplate 0.8 + mounting allowance 0.9 + cell 6.3 + swelling/clearance 1.0 + NFC/ferrite 0.8 + rear cover 1.1 = 13.2. Camera at top has separate cutouts and bump; rear lens cover/clearance uses z=14.5–15.2. Tolerances and actual stack require CAD. No compressive load on pouch cell.

### Camera system
Rear: Sony LYTIA 700 class 50 MP 1/1.56-type sensor (reference); target 24 mm equivalent, f/1.8, autofocus and OIS, 12.5 MP binned capture, 4K30 video target. Lens supplier must validate image circle, chief-ray angle, OIS travel, thermal and bump dimensions. Front: generic 8 MP fixed-focus, target 80° diagonal, f/2.2, 1080p30; supplier TBD. Rear and front supply gated by physical privacy slide with independent visible power indicators; physical Core lens shutters are not specified. Pin: OV2640 class 1600×1200 JPEG, fixed focus, target 85° diagonal, f/2.4, no video or autofocus; optical quality is for visual context, not replacement photography. Core camera preview also available through native camera outside the demo.

## Pin envelope
48 × 28 × 14 mm (1.89 × 1.10 × 0.55 in), target 28 g excluding optional clip tolerance. x=0–28, y=0–48, z=0–14 from lens-facing front; clip protrudes beyond z=14 by target 3 mm. When docked, external body adds 14 mm to Core (27.2 mm total excluding clip; stow/remove clip in docking design). Front physical shutter slides sideways across camera; separate electrical switch cuts camera power and enables hardwired LED only when supply is active. No microphone on Pin; Core handles voice.

| Item | x | y | z | Notes |
|---|---:|---:|---:|---|
| Front cover/shutter | 1–27 | 1–47 | 0–2 | lens opening at x=14 y=9 |
| Camera module | 7–21 | 3–16 | 2–8 | 14×13×6 reserved |
| Main PCB | 2–26 | 17–45 | 2–5 | ESP32-S3, flash/PSRAM, regulator |
| Protected 180 mAh cell | 5.5–22.5 | 20–42 | 6–10 | 17×22×4 target; isolate and leave swelling clearance |
| Antenna keepout | 2–26 | 43–47 | 2–12 | tune with clip, housing, body and dock |
| Capture switch | 23–28 | 9–15 | 4–9 | tactile side button |
| LED | 22–25 | 5–8 | 2–5 | visible camera-supply indicator |
| Charging contacts | 9–19 | 28–35 | 11–14 | protected dock contacts, separate charger circuit |
| Rear cover/clip mount | 1–27 | 1–47 | 12–14 | retain without pinching cell |

Pin rear spring clip mounts to clothing; detachable or flush for docking. Keyed magnets and retention feature keep orientation fixed, not relied on for electrical safety. Core dock current-limited nominal 5 V, ≤0.5 W target; Pin charge IC sets safe current for selected cell, temperature sensing and protection required. Charge only under valid contact/temperature checks. BLE for pairing/control, Wi-Fi for single JPEG transfer. No background capture. Threat model: lost Pin, replay, malicious provider, shutter failure; require authenticated provisioning, nonce-based command freshness and disconnect cancellation. Hardware proof and protocol implementation pending.

## Power model (not measurements)
Core nominal 3.8 Ah × 3.85 V = 14.63 Wh. At 90% usable budget = 13.17 Wh. Example 16 h workload: 10 h idle × 0.15 W = 1.50 Wh; 4 h display/light × 1.10 W = 4.40 Wh; 1.5 h navigation × 2.50 W = 3.75 Wh; 0.5 h camera/compute × 4 W = 2.00 Wh; total 11.65 Wh, margin 1.52 Wh including dock/variation. 16 h is conditional, not guaranteed; modem, temperature and aging may erase margin. Cell volumetric target ≈556 Wh/L before pack overhead; supplier feasibility unverified. Pin 0.18 Ah × 3.85 V = 0.693 Wh; 85% usable ≈0.589 Wh. 12 h standby at 25 mW = 0.30 Wh; 30 captures × 5 s × 1 W / 3600 = 0.042 Wh; remaining ≈0.247 Wh; actual BLE/Wi-Fi duty cycle must be measured. Pin cell target ≈463 Wh/L. No runtime or charging claim until testing.

## Manufacturing gate
Require actual supplier datasheets, electrical schematics, PCB layout, tolerance analysis, antenna simulation and test, thermal measurements, qualified pack and charger review, IEC 62133-2 / UN 38.3 as applicable, RF/SAR and local regulatory/carrier approvals, accessibility, drop and ingress tests. The drawing is not manufacturing-ready. Do not assemble or charge a custom lithium pack from these conceptual dimensions.

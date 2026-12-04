# Nicolás Norton — 3D Portfolio World (`norton-world/`)

An explorable React Three Fiber + Rapier 3D hillside workshop and coastal island for Nicolás Norton (Ecuador-based builder working with US small businesses at `$50/hour`), paired with an indexable plain HTML fallback (`/html`).

## Current Scope (Core Island First)
- **Central Authored Island & Zones:**
  - Landing Courtyard `(0, 0, 0)` with Skip-to-Work HTML board
  - Lead Gen Boulevard
  - CRM Workshop
  - Ads Billboard Valley
  - Website Atelier
  - AI Lab
  - Contact Dock (GHL-backed form + booking CTA)
- **Project Pavilions (Allowed Work Only):**
  - Real projects: `MM Centro Estético`, `Vinardos`, `HIMIKO`, `Polinauta`, `FigoWebs`
  - Fictional demos (labeled as demos): `Ridgeline Heating & Air (Demo)`, `Willowbrook Family Dental (Demo)`, `Beacon AI (Demo)`, `Ridgeline Ads & Lead Reporting (Demo)`
  - Zero INHAUS content.
- **Controls & Accessibility:**
  - `WASD` / Arrow keys to drive, `M` or HUD Map to teleport to any zone, `Esc` for Pause Menu (High / Low-Power quality toggle, Audio Mute, Reset Position, Open HTML Fallback).
  - Mobile touch thumbstick + Zone Map drawer.
  - `prefers-reduced-motion: reduce` defaults to the plain HTML fallback (`/html`) with an option to enter 3D.

## Performance Notes
Target: smooth interactive frame rate in the central courtyard on a mid-range laptop, with Low-Power mode disabling shadows and reducing pixel ratio. Measure on target hardware before publishing any performance figures.

# DESIGN_BRIEF.md: CSI DBIT website
 
**Status:** Draft for owner sign-off. Open choices are marked **OPEN**. Nothing is built yet.
**Source:** the owner's design philosophy. Anything the owner has not stated is marked **[proposal]**.
 
---
 
## 1. Character
 
The site should feel real, living and inspired by real things, not like a template. It should have personality and artistic flair, as a place people have made, while staying a student society site: not cartoonish, not corporate.
 
## 2. What to avoid
 
- SaaS and AI-generated look: gradient blobs, glass effects, floating pill buttons, generic illustrations, dashboard-style cards.
- Uniformity: identical cards in rows, three-column feature blocks, equal padding everywhere, everything centred and symmetric.
- Colour outside the palette: no one-off hex values, gradient glows or coloured shadows.
- Enterprise tone: students should feel invited, not sold to.
- Cartoonish treatment: no mascots, sticker overload or comic fonts.
- Motion without purpose: nothing moves just because it can.
 
## 3. Inspiration
 
Design choices are drawn from real-life objects and materials, so surfaces feel handled and lived-in. The specific objects are **OPEN**: several options will be tested before one is chosen (see the appendix).
 
## 4. Colour
 
Colour comes only from a defined palette. Every colour is a named token, and no other colour is used anywhere, including in images recoloured by CSS.
  
## 5. Surfaces: texture and handling
 
- Texture: a generated grain (inline SVG, no image files) at low opacity on the main surface.
- Handling: slightly uneven edges and small signs of wear on some surfaces, used sparingly.
- Limit: no more than three texture treatments on the whole site, so texture stays a system and not a costume.
 
## 6. Controlled randomness
 
- Small rotations (within about ±2.5°) and offsets of a few pixels, with varied sizes.
- **Seeded, not random on each load:** each item's variation is derived from its `id`, so the layout is stable for visitors and identical on every reload.
- Variation applies to only some items, never to two neighbours in the same way.
- Under reduced motion, the variation stays but is static.
 
## 7. Layout: a stream, not blocks
 
- **No section boxes.** A page is one continuous surface. Sections are separated by changes in density, not borders.
- **Density as a tool.** A busy passage (several items close together) is followed by a calm one (one large statement with generous space). Each page should contain at least one busy and one calm moment.
- Content flows with offsets rather than a fixed grid. A loose underlay can keep alignment, but items should not snap to it every time.
- Mobile keeps the same order and rhythm, with related busy items staying grouped.
 
## 8. Typography
 
**OPEN.** Requirements: a face with character that feels printed, legible for long history text, a Devanagari fallback for "मुंबई", a free licence, self-hosted, and not one of the overused defaults (Inter, Poppins, Roboto, Open Sans, Space Grotesk). The legacy site used Poppins.
 
**[proposal]**
- Display: Fraunces (OFL), a soft, slightly irregular variable serif.
- Text: Atkinson Hyperlegible (OFL), built for legibility.
- Annotations (rare): Kalam (OFL), a few uses per page at most.
- Devanagari fallback: Noto Sans Devanagari (OFL), subset to the characters used.
 
Glyph coverage and licences are checked before commitment. Use one display face; two is the maximum.
 
## 9. Motion: three axes, GSAP, with restraint
 
GSAP is loaded from a CDN at a pinned, verified version. If it fails to load, the page remains fully usable.
 
| Axis | Purpose | Rules |
|---|---|---|
| **1. Ambient** | Constant, low-stimulus life in the background | Amplitude under 2 px or 0.5°; slow cycles (over 8 s); at most two ambient elements per screen |
| **2. Micro** | Feedback on hover, press and focus | 120–250 ms; always on; reduced to opacity changes under reduced motion |
| **3. Awe** | One memorable moment that amazes | At most once per page; never on the events list; never blocks reading |
 
**Combination rule:** an element never has all three by default. Most elements have Axis 2 only. A page's awe moment may sit on top of ambient background life.
 
**Rhythm:** awe moments come right after calm passages, so they land.
 
**Accessibility:** `prefers-reduced-motion` disables Axes 1 and 3 and reduces Axis 2 to simple changes. No information is conveyed by motion alone.
 
## 10. Components
 
Components take their character from the chosen inspiration, so they are designed after that choice. Until then they keep only the general rules above: textured surfaces, seeded variation, restrained motion, and clear states for hover, focus and press.
 
## 11. Page flow
 
| Page | Busy moments | Calm moments |
|---|---|---|
| Home | Hero with an awe moment; recent events in a dense cluster | Vision and mission as one large statement |
| Events | Filters and a dense cluster of events | Page header and empty states |
| Event detail | Poster and key facts together | Long description with generous space |
| Team | Members grouped by year, dense | 
| Gallery | Photo cluster | Album titles with space around them |
| History | Timeline with an awe moment | Each year as a short, quiet entry |
| Membership and contact | The email and how to join | Nothing extra |
 
## 12. Accessibility and quality (non-negotiable)
 
WCAG AA contrast; visible focus rings in `--accent`; no text placed on texture below AA; alt text for all posters and photos; everything reachable by keyboard; no motion-only information; texture and variation never hide text.
 


 

 
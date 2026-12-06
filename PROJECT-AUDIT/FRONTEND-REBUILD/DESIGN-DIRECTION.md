# Revised Design Direction — AceBadminton Rebuild (Structural)

## Fail Analysis of Previous Attempt
- Previous attempt was too similar to the original structural layout (list/grid-focused).
- Lacked deep animation and immersive, storytelling-driven UI.
- Visual system felt "applied" rather than "built-in".

## Redesign Strategy
1. **Homepage Re-composition:** 
   - **Hero:** Move from full-screen generic to asymmetric, typographic, and motion-heavy.
   - **Stats:** Integrate into an interactive, animated Bento-Grid style component.
   - **Products:** Replace static list with a dynamic, touch-friendly carousel.
2. **Design Tokens (Overriding generic AI output with Reference-Image Auth):**
   - **Background:** `#0b0f19` (Obsidian)
   - **Accent:** `#00e676` (Electric Emerald)
   - **Typography:** `font-display` (bold, geometric, uppercase, tracking-wider).
3. **Motion:** Use `framer-motion` for staggered reveals of grid items and hover-state expansion.

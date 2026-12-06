# Frontend Architecture — AceBadminton Rebuild

## Framework Stack
- **Framework:** React 19 + TypeScript + Vite
- **Styling:** Tailwind CSS (v4)
- **State Management:** Zustand
- **Routing:** React Router DOM (v7)
- **API Client:** Axios
- **Icons:** Lucide React

## Rebuild Strategy
1. **Module Reorganization:** Keep existing module boundaries but switch to Tailwind CSS utility classes, removing manual inline styling (`style={{ ... }}`).
2. **Design System Integration:** Replace `theme/constants.ts` and `App.css` styles with Tailwind theme configuration or a unified design-tokens utility (using Tailwind's theme system).
3. **Component Refactoring:**
    - Rebuild `Header` for glassmorphism / sticky behavior.
    - Rebuild `Home` to use immersive hero, stats, and card grids from new design.
    - Rebuild `ProductCard` with hover animations, better image handling.
    - Refactor `ChatInterface` to fit into a sleek floating action widget (FAB) + panel.
4. **Interactive Layers:**
    - Use Framer Motion (or simple Tailwind transitions) for smooth reveals, hover effects, and slide transitions.
5. **Responsiveness:** Adopt strict Tailwind mobile-first responsive breakpoints (`md:`, `lg:`, `xl:`).

# Design: Sadu loom

Direction: the order is a hand-woven strip. Geometry is inspired by Saudi Sadu weaving (bands, lozenges); it is not a copy of any traditional pattern.

- **Color:** drenched indigo field (#12112f / #1c1b4b) for every customer screen; madder red #c8372d and saffron #f2a900 as band colors; ivory #f6f1e7 for text; Saudi green #0b7d45 floods the Ready state. Red is decoration only (low contrast on indigo). Board: cool lavender-white by day, indigo at night.
- **Type:** Reem Kufi (display: numbers, headings), Readex Pro (UI). Receipt number max 6rem.
- **Patterns:** only on edges and bands (`.sadu-edge`, `.loom-*`, `.meter-fill`); never behind content.
- **Motion:** one authored moment, the shuttle weaving the active band; Ready ripples and bell. All CSS motion off under prefers-reduced-motion.
- **Game:** bean catch, optional, 30 s, best score in localStorage only; unmounts when the order is Ready.
- **Forbidden:** cream + terracotta, serif display, gradient text, thick side borders, pattern behind text.

---
"@culmen/tokens": minor
"@culmen/css": minor
"@culmen/mcp": minor
---

A `.culmen` root shows high contrast colors, in light and dark mode, when the device asks for more contrast. Text reaches 7:1 on every background and lines reach 3:1. Set `data-contrast="more"` on the root to always use them or `data-contrast="standard"` to never do so. An app that overrides a color by hand sets its high contrast value too. `defineTheme` works both out. An app that loads `tokens.css` alone adds `@culmen/tokens/contrast.css`. The filled part of Slider, RangeSlider, Rating and AudioClip takes `--culmen-color-accent-filled`, which is the text color in high contrast. An invalid slider takes `--culmen-color-danger-filled`.

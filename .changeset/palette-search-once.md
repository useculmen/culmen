---
"@culmen/solid": patch
---

CommandPalette draws its rows once for each new search text, so Solid no longer logs `EFFECT_RELAY_TEAR` in development while a person searches.

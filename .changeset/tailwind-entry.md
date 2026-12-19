---
"@culmen/tokens": minor
---

Add `@culmen/tokens/tailwind.css`, an optional entry for Tailwind CSS 4 apps. Imported before `tailwindcss`, it loads the theme, maps the semantic and scale tokens into Tailwind's theme so utilities such as `bg-surface`, `p-4` and `rounded-control` resolve to Culmen tokens, and orders the Culmen layers between Tailwind's `base` and `utilities`.

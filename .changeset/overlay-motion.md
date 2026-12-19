---
"@culmen/tokens": minor
"@culmen/css": minor
---

Add enter and exit motion to overlays. New tokens name the motion by its job, with a faster exit than enter: `--culmen-duration-popup` (150ms) and `--culmen-duration-popup-exit` (120ms), `--culmen-duration-overlay` (200ms) and `--culmen-duration-overlay-exit` (150ms), and `--culmen-easing-exit`. Popover, Hover Card, Tooltip, Menu and the Select, Combobox and Date Picker lists fade and scale from their anchor. Dialog, Alert Dialog and Command Palette fade and scale with their backdrop, and Drawer slides in from its side. With reduced motion, overlays only fade.

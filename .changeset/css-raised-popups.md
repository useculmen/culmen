---
"@culmen/css": minor
---

Menus, dialogs and other popups are lighter than a card in dark mode. An app that overrides `--culmen-color-bg-surface`, `-bg-hover`, `-bg-pressed` or `--culmen-color-border-default` in dark mode, or on a section below the `.culmen` root, sets `--culmen-color-raised-bg`, `-raised-bg-hover`, `-raised-bg-pressed` or `-raised-border` too. The problem message of DataGrid and the status bar of Gantt take these colors as well, and no longer `--culmen-data-grid-rule`, `--culmen-gantt-rule` or `--culmen-gantt-bg`.

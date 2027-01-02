---
"@culmen/core": patch
"@culmen/react": patch
"@culmen/solid": patch
---

Chart sums itself up in the language of LocaleProvider, with new `chart.` messages to translate. Chart, Sankey and Treemap also write their numbers in that language, and FileUpload and DataImport their file sizes. `chartSummary` from `@culmen/core/chart` now takes the targets, a translate function and a locale.

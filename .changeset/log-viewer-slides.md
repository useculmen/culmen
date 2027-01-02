---
"@culmen/core": minor
"@culmen/react": patch
"@culmen/solid": patch
---

New lines and a search in a long LogViewer are about three times as fast, and a VirtualList or MessageFeed takes new items at its end without reading the others again. In `@culmen/core`, `createLogReader` filters and searches a log and takes the place of `filterLog` and `searchLog`, and `logWords` and `logColumns` take what it read. In `@culmen/core/engines/grid`, the layout from `createRowLayout` has `withRows`, which returns the layout of other rows, in place of `setRows`, and its `placeAmong` takes such a layout.

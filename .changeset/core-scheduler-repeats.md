---
"@culmen/core": minor
---

Events in `@culmen/core/engines/time` can repeat. `ScheduledEvent` takes `repeat`, `except`, `timeZone`, `series` and `occurrence`, and `occurrencesIn` gives the occurrences that show in a range, on the clock of the event across time zones and daylight saving. `moveEvent` and `changeEvents` take a change to one occurrence with a `scope` of `one`, `following` or `all`, and `repeatScopes` says which of these a change can mean. An `EventMoveRequest` can also set or stop the repeat.

`EventMove` gains `occurrence`, `scope` and `added`, and its `event` is always the id of a stored event. `landedEvent` now takes the shown events, the move and the time zone.

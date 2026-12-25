---
"@culmen/core": minor
---

`@culmen/core/engines/time` reads, writes and describes how an event repeats. `readRepeat` takes RRULE text from RFC 5545, such as `FREQ=WEEKLY;INTERVAL=2;BYDAY=TU`, and returns nothing for a rule it does not cover, so a rule never changes its meaning. `writeRepeat` writes it back, `describeRepeat` puts it in words, `repeatDays` gives its days in a range, and `nextStarts` gives the next times it starts, across months, leap years and daylight saving.

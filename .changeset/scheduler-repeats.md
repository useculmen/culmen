---
"@culmen/solid": minor
"@culmen/react": minor
---

Events of Scheduler and ResourceTimeline can repeat. `repeat` takes a rule such as `FREQ=WEEKLY;BYDAY=TU`, and each occurrence shows on its day at the same clock time, also when summer time starts or ends. Moving an occurrence asks whether to change only this one, this and later ones, or all of them, and `onEventsChange` is called once with the answer. Set `repeatable` to put RepeatField in the form of an event.

`onEventPress`, `editable` and `children` get the occurrence that was pressed, with an id of its own and the id of its event in `series`.

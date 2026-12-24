---
"@culmen/core": minor
---

Add the parts that Annotations, PlanReview and ChangeReview share between frameworks: `createAnnotationDrafts` holds the comments a person is writing, `createAnnotationFocus` moves focus on when a comment goes, and `watchPassages` with its helpers follows the selection in a text. `showPlan`, `planAnswer` and `createChangeFocus` do the same for a plan and for staged changes.

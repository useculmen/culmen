---
"@culmen/core": minor
"@culmen/solid": minor
"@culmen/react": minor
---

MessageActions takes `rating`, `defaultRating` and `onRatingChange` in place of `liked`, `disliked` and `onFeedback`. Without `rating` it keeps the rating itself. Change `liked={rating === "like"} disliked={rating === "dislike"} onFeedback={setRating}` to `rating={rating} onRatingChange={setRating}`.

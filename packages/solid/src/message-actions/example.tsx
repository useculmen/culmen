import "@culmen/css/message-actions.css";
import { createSignal } from "solid-js";
import { MessageActions, type MessageRating } from "./message-actions.tsx";

export function Example() {
  const [rating, setRating] = createSignal<MessageRating>(null);
  return (
    <MessageActions
      aria-label="Actions for this response"
      copyText="Retry the upload in a loop."
      liked={rating() === "like"}
      disliked={rating() === "dislike"}
      onFeedback={setRating}
      onRetry={() => setRating(null)}
      visibility="always"
    />
  );
}

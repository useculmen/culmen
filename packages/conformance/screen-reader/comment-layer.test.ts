import { test } from "vitest";
import { useScreenReader } from "./reader.ts";

const { open, press } = useScreenReader();

test("CommentLayer names who commented on what, and which comment is open", async () => {
  await open(
    "components-data-display-commentlayer--playground",
    ".culmen-comment-layer__pin",
    "Comment by Ben Ito on New invoice button",
    "not pressed",
  );
  await press("Tab", "Comment by Maya Chen on Late figure", "pressed");
  await press("Tab", "Unread comment by Sam Reyes on Invoice INV-1043");
  await press("Enter", "pressed");
});

test("CommentLayer picks a part with the keyboard and starts a comment on it", async () => {
  await open("components-data-display-commentlayer--beside-comments", "button", "Comment");
  await press(
    "Enter",
    "Pick what to comment on",
    "tool bar",
    "Comment on New invoice button",
    "button",
  );
  await press("ArrowRight", "Comment on Key figures");
  await press("ArrowRight", "Comment on Unpaid figure");
  await press("Enter", "Your comment");
});

test("CommentLayer gives the focus back when a person stops picking", async () => {
  await open("components-data-display-commentlayer--beside-comments", "button", "Comment");
  await press("Enter", "Comment on New invoice button");
  await press("Escape");
  await press("Escape", "Comment", "button");
});

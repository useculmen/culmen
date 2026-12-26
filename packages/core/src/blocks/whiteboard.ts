import { whiteboardActions } from "../engines/whiteboard/actions.ts";
import type { BlockSpec } from "./index.ts";

export default {
  name: "Whiteboard with an agent",
  summary:
    "A board that people and an agent work on together. The agent's changes show on the board at once with its name at them, and a person keeps or undoes each one in the review beside it.",
  components: ["button", "change-review", "heading", "whiteboard"],
  actions: whiteboardActions,
} as const satisfies BlockSpec;

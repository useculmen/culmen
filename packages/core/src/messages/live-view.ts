import type { MessageGroup } from "../translate.ts";

export const liveViewMessages = {
  "liveView.agent": "The agent",
  "liveView.preparing": "Opening the screen",
  "liveView.running": "{agent} is working here",
  "liveView.paused": "{agent} is paused",
  "liveView.done": "{agent} is finished here",
  "liveView.failed": "The screen stopped working",
  "liveView.held": "You are in control. {agent} is waiting",
  "liveView.takeOver": "Take over",
  "liveView.giveBack": "Give back",
  "liveView.retry": "Try again",
} as const satisfies MessageGroup;

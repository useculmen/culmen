import type { MessageGroup } from "../translate.ts";

export const handoffMessages = {
  "handoff.you": "You",
  "handoff.to": "to",
  "handoff.waiting": "Waiting for {name}",
  "handoff.waitingForYou": "Waiting for you",
  "handoff.running": "{name} is working on it",
  "handoff.runningByYou": "You are working on it",
  "handoff.done": "Given back",
  "handoff.denied": "Declined",
  "handoff.accept": "Take over",
  "handoff.decline": "Decline",
  "handoff.giveBack": "Give back",
  "handoff.note": "Note for {name}",
} as const satisfies MessageGroup;

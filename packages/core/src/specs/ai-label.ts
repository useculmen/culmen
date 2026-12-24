import { generateIcon } from "@culmen/icons";
import { defineSpec } from "../spec.ts";

export default defineSpec({
  name: "AiLabel",
  category: "agents",
  status: "beta",
  summary:
    "Marks content that AI wrote, edited or made, and can say in words how sure the agent is and what to check.",
  behavior: [
    "`work` says what AI did: it wrote the content, edited what a person wrote, or made something that is not text, such as a picture.",
    "`confidence` says in words how sure the agent is. It shows no number, because a percentage reads as more exact than it is. Leave it out when the agent gave none, instead of guessing one.",
    "Its children say why, or what to check, such as which figure the agent could not find. Write them for this content. A sentence that is the same everywhere is soon skipped.",
    "Take the label away when a person has rewritten the content, and use `edited` when AI changed a person's words.",
  ],
  parts: {
    root: { element: "span" },
    icon: { element: "svg" },
    work: { element: "span" },
    confidence: { element: "span" },
    reason: { element: "span" },
  },
  props: {
    work: { type: ["written", "edited", "made"], default: "written" },
    confidence: { type: ["unstated", "low", "medium", "high"], default: "unstated" },
  },
  data: { children: { type: "content", holds: "Why the agent is this sure, or what to check" } },
  markup: {
    html: `<span class="culmen-ai-label"><svg class="culmen-icon culmen-ai-label__icon" data-size="sm" aria-hidden="true"><use href="#${generateIcon.name}"></use></svg><span class="culmen-ai-label__work">Written by AI</span><span class="culmen-ai-label__confidence">The agent is not sure</span><span class="culmen-ai-label__reason"></span></span>`,
    slots: { children: ".culmen-ai-label__reason" },
    attributes: { work: "data-work", confidence: "data-confidence" },
  },
  dataAttributes: ["data-work", "data-confidence"],
  cssVars: ["--culmen-ai-label-icon-color", "--culmen-ai-label-confidence-color"],
  keyboard: {},
  a11y: { role: "none", wcag: ["1.3.1", "1.4.1", "1.4.3", "1.4.10"] },
  useWhen: [
    "Content that AI wrote sits among content that people wrote, such as a summary on a customer's page",
    "People may act on what an agent found, and it is not equally sure of everything",
  ],
  doNotUseWhen: [
    "The messages of an agent in a chat: Message already names their author",
    "Showing the sources of a claim: use InlineCitation or Sources",
    "Letting people look over what an agent changed: use ChangeReview",
    "A button that asks AI to do something: use Button with the generate icon",
  ],
});

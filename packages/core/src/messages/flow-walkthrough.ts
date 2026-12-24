import type { MessageGroup } from "../translate.ts";

export const flowWalkthroughMessages = {
  "flowWalkthrough.wholeFlow": "Whole flow",
  "flowWalkthrough.previous": "Previous",
  "flowWalkthrough.next": "Next",
  "flowWalkthrough.play": "Play",
  "flowWalkthrough.pause": "Pause",
  "flowWalkthrough.showStages": "Show stages",
  "flowWalkthrough.showScreens": "Show screens",
  "flowWalkthrough.start": "Start at {title}",
  "flowWalkthrough.open": "Look closer at {stage}",
  "flowWalkthrough.earlier": "Earlier stage",
  "flowWalkthrough.place": "{stage}, stage {position} of {total}",
  "flowWalkthrough.size": {
    one: "{count} screen. Press Play, or choose the screen.",
    other: "{count} screens. Press Play, or choose where to start.",
  },
  "flowWalkthrough.screens": { one: "{count} screen", other: "{count} screens" },
  "flowWalkthrough.choose": "Choose a screen to start there.",
  "flowWalkthrough.leadsTo": "Leads to {steps}",
  "flowWalkthrough.labelled": "{title} ({label})",
  "flowWalkthrough.end": "The flow ends here",
} as const satisfies MessageGroup;

import type { MessageGroup } from "../translate.ts";

export const signaturePadMessages = {
  "signaturePad.prompt": "Sign here",
  "signaturePad.empty": "Signature, empty",
  "signaturePad.signed": "Signature, signed",
  "signaturePad.type": "Type instead",
  "signaturePad.draw": "Draw instead",
  "signaturePad.name": "Type your name",
  "signaturePad.undo": "Undo",
  "signaturePad.clear": "Clear",
} as const satisfies MessageGroup;

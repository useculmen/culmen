import type { BlockSpec } from "./index.ts";

export default {
  name: "Sign in and sign up",
  summary:
    "A sign-in card with a password, a passkey and a code, and a split sign-up page with email, password and consent fields.",
  components: ["button", "card", "checkbox", "password-field", "sign-in", "text-field"],
} as const satisfies BlockSpec;

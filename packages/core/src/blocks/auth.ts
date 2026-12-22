import type { BlockSpec } from "./index.ts";

export default {
  name: "Sign in and sign up",
  summary: "A sign-in card and a split sign-up page with email, password and consent fields.",
  components: ["button", "card", "checkbox", "password-field", "text-field"],
} as const satisfies BlockSpec;

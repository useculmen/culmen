import type { SignInAnswer } from "@culmen/core/engines/sign-in";

export const check = (email: string, password: string): SignInAnswer =>
  email === "mona@example.com" && password === "correct horse"
    ? { status: "done" }
    : { status: "failed" };

import type { SignInHandlers } from "@culmen/core/engines/sign-in";

export const signInEmail = "mona@example.com";

const soon = <T>(answer: T) => new Promise<T>((resolve) => setTimeout(() => resolve(answer), 400));

const codeStep = { status: "next", step: "code", sentTo: signInEmail, resendAfter: 120 } as const;

export const sampleSignIn = {
  onPassword: ({ password }) =>
    soon(password === "correct horse" ? { status: "done" } : { status: "failed" }),
  onSendCode: () => soon(codeStep),
  onCode: ({ code }) => soon({ status: code === "482913" ? "done" : "failed" }),
  passkey: {
    options: () => soon({ challenge: "c2FtcGxlLWNoYWxsZW5nZQ", userVerification: "preferred" }),
    verify: () => soon({ status: "done" }),
  },
} satisfies SignInHandlers;

export const sampleEmailFirst = {
  ...sampleSignIn,
  onEmail: () => soon({ status: "next", step: "password" }),
} satisfies SignInHandlers;

export const sampleProviders = [
  { id: "work", label: "your work account" },
  { id: "school", label: "your school account" },
];

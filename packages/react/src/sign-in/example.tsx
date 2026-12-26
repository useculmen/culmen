"use client";

import "@culmen/css/sign-in.css";
import type { SignInAnswer } from "@culmen/core/engines/sign-in";
import { SignIn } from "./index.ts";

const ask = async (path: string, body: unknown): Promise<SignInAnswer> => {
  const response = await fetch(path, { method: "POST", body: JSON.stringify(body) });
  return response.json();
};

export function Example() {
  return (
    <SignIn
      onPassword={(entry) => ask("/api/sign-in", entry)}
      onDone={() => location.assign("/home")}
    />
  );
}

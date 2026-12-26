import { createServerFn } from "@tanstack/react-start";
import { check } from "./account.server.ts";

export const signIn = createServerFn({ method: "POST" })
  .validator((entry: { email: string; password: string }) => ({
    email: String(entry?.email),
    password: String(entry?.password),
  }))
  .handler(({ data }) => check(data.email, data.password));
